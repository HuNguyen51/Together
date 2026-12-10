package domain

import (
	"strings"
	"time"
	"unicode/utf8"
)

const (
	// MessageBodyMax khớp CHECK messages_body_length (db/schema/04_messages.sql).
	MessageBodyMax = 2000
	// MessagePageMax: mỗi lần GET trả tối đa bấy nhiêu tin (docs/03 "Tin nhắn").
	MessagePageMax = 100
)

// Message là một tin nhắn trong phòng chat của plan (docs/02 bảng messages).
type Message struct {
	ID        string
	PlanID    string
	SenderID  string
	Body      string
	CreatedAt time.Time
}

// MessageView là tin nhắn kèm người gửi, dùng để trả về cho app.
type MessageView struct {
	Message
	Sender UserSummary
}

// CanReadMessages (R-05): chỉ host và thành viên APPROVED đọc được tin nhắn của plan.
// request là yêu cầu còn hiệu lực của userID trên plan (nil nếu không có).
func CanReadMessages(plan Plan, userID string, request *JoinRequest) error {
	if plan.HostID == userID {
		return nil
	}
	if request != nil && request.Status == JoinRequestApproved {
		return nil
	}
	return ErrForbidden
}

// CanSendMessage = R-05 + R-07: plan đã huỷ thì không gửi được tin mới (vẫn đọc được).
// Plan đã qua giờ vẫn chat được, để mọi người nhắn sau buổi.
func CanSendMessage(plan Plan, userID string, request *JoinRequest) error {
	if err := CanReadMessages(plan, userID, request); err != nil {
		return err
	}
	if plan.Status == PlanStatusCancelled {
		return ErrPlanClosed
	}
	return nil
}

// NormalizeMessageBody bỏ khoảng trắng hai đầu và kiểm tra độ dài 1–2000 ký tự.
func NormalizeMessageBody(body string) (string, error) {
	b := strings.TrimSpace(body)
	if b == "" {
		return "", ValidationError("body is required")
	}
	if utf8.RuneCountInString(b) > MessageBodyMax {
		return "", ValidationError("body must be at most 2000 characters")
	}
	return b, nil
}
