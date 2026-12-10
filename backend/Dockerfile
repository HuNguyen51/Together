# Tầng 1: build ra một file chạy duy nhất.
FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api

# Tầng 2: image nhỏ chỉ chứa file chạy.
FROM alpine:3.22
# uid cố định 10001 để db-init (db/run.sh) cấp quyền thư mục ảnh đúng cho user này.
RUN adduser -D -H -u 10001 app && mkdir -p /data/uploads && chown app /data/uploads
COPY --from=build /out/api /usr/local/bin/api
USER app
EXPOSE 3000
ENTRYPOINT ["api"]
