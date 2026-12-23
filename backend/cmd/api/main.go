// Điểm khởi động API và là nơi DUY NHẤT nối các lớp với nhau:
// adapter (postgres, security, storage) → usecase → adapter http → server.
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	httpadapter "together/internal/adapter/http"
	"together/internal/adapter/postgres"
	"together/internal/adapter/security"
	"together/internal/adapter/storage"
	"together/internal/config"
	"together/internal/usecase"
)

func main() {
	if err := run(); err != nil {
		slog.Error("server stopped", "err", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	db, err := pgxpool.New(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer db.Close()
	if err := db.Ping(ctx); err != nil {
		return err
	}

	// Nối các lớp.
	userRepo := postgres.NewUserRepo(db)
	auth := usecase.NewAuthService(
		userRepo,
		security.NewBcryptHasher(),
		security.NewJWTService(cfg.JWTSecret, cfg.TokenTTL),
	)
	files, err := storage.NewDisk(cfg.UploadDir)
	if err != nil {
		return err
	}
	planRepo := postgres.NewPlanRepo(db)
	plans := usecase.NewPlanService(planRepo, files, time.Now)
	joins := usecase.NewJoinService(planRepo, postgres.NewJoinRequestRepo(db), time.Now)
	messages := usecase.NewMessageService(planRepo, postgres.NewMessageRepo(db))

	server := &http.Server{
		Addr: ":" + cfg.Port,
		Handler: httpadapter.NewRouter(auth, usecase.NewProfileService(userRepo, files), plans, joins, usecase.NewImageService(files), messages,
			httpadapter.Files{Root: files.Root(), PublicBaseURL: cfg.PublicBaseURL}, db),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
	}

	errCh := make(chan error, 1)
	go func() {
		slog.Info("api listening", "addr", server.Addr)
		errCh <- server.ListenAndServe()
	}()

	select {
	case err := <-errCh:
		if !errors.Is(err, http.ErrServerClosed) {
			return err
		}
	case <-ctx.Done():
		slog.Info("shutting down")
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		return server.Shutdown(shutdownCtx)
	}
	return nil
}
