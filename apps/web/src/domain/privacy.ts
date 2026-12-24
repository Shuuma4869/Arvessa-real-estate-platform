export type PrivacyRequestKind = "ACCESS" | "RECTIFY" | "RESTRICT" | "ERASURE";
export type PrivacyRequestStatus = "OPEN" | "IN_REVIEW" | "FULFILLED" | "RETAINED_BY_LAW";

export interface PrivacyRequest {
  id: string;
  buyerId: string;
  kind: PrivacyRequestKind;
  reason: string;
  status: PrivacyRequestStatus;
  resolutionNote?: string;
  reviewerId?: string;
  createdAt: number;
  updatedAt: number;
}

export const privacyKindNames: Record<PrivacyRequestKind, string> = {
  ACCESS: "Truy cập & trích xuất dữ liệu",
  RECTIFY: "Chỉnh sửa thông tin",
  RESTRICT: "Hạn chế xử lý tiếp thị",
  ERASURE: "Yêu cầu xóa dữ liệu",
};

export const privacyStatusNames: Record<PrivacyRequestStatus, string> = {
  OPEN: "Tiếp nhận mới",
  IN_REVIEW: "Đang rà soát",
  FULFILLED: "Đã hoàn tất",
  RETAINED_BY_LAW: "Lưu trữ theo nghĩa vụ luật định",
};
