# Checklist phát hành

Mã nguồn chính ngày 21/12/2026: `vn.bepmay.asmr`, 0.1.6, versionCode 7, min API 23, target API 35. Build đang xuất APK. Google Play yêu cầu AAB cho app mới và target API 36+ tại thời điểm này.

- [ ] Mở đúng Play Console vừa khôi phục; xác minh tên tài khoản, trạng thái và quyền Production. Tìm package trước khi tạo listing để tránh trùng.
- [ ] Xem versionCode cao nhất từng tải lên ở mọi track. Chỉ dùng 0.1.7/code 8 nếu code chưa dùng và hợp lệ; xác minh dấu vân tay khóa phát hành/khóa tải lên, không đổi khóa tùy tiện.
- [ ] Build trên Phạm11: APK để cài thử, AAB để nộp. Ghi package, phiên bản, API, checksum, commit; kiểm chữ ký và validate AAB bằng bundletool.
- [ ] Test thiết bị thật: múc, thả, nếm, lưu sổ qua khởi động lại; thử offline, ba công tắc âm thanh, chế độ tay trái/phải, điện thoại và tablet Android 16. Kiểm cài đè nếu cùng khóa; không gỡ bản có dữ liệu khi chưa được phép.
- [ ] Hoàn thiện nội dung vi-VN, icon, banner, ảnh game thật; xác nhận bản quyền tài sản; giữ phương án game miễn phí.
- [ ] Chuẩn bị URL chính sách riêng tư công khai và đường dẫn trong app; rà Data Safety, quảng cáo, quyền truy cập, xếp hạng IARC, đối tượng tuổi và Families nếu hướng tới trẻ em.
- [ ] Tạo/điền listing nháp đúng tài khoản. Kiểm kết quả tải AAB, pre-launch report và yêu cầu riêng của Play Console. Chốt bản ký và bộ khai báo trước khi gửi duyệt công khai.

[Nguồn target API](https://support.google.com/googleplay/android-developer/answer/11926878) · [Android App Bundle](https://support.google.com/googleplay/android-developer/answer/9844279) · [Chuẩn bị xét duyệt](https://support.google.com/googleplay/android-developer/answer/9859455)
