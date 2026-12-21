# Checklist phát hành

Mã nguồn chính ngày 21/12/2026: `vn.bepmay.asmr`, 0.1.6, versionCode 7, min API 23, target API 35. Build đang xuất APK. Google Play yêu cầu AAB cho app mới và target API 36+ tại thời điểm này.

- [ ] Mở đúng Play Console vừa khôi phục; xác minh tên tài khoản, trạng thái và quyền Production. Tìm package trước khi tạo listing để tránh trùng.
- [ ] Xem versionCode cao nhất từng tải lên ở mọi track. Chỉ dùng 0.1.7/code 8 nếu code chưa dùng và hợp lệ; xác minh dấu vân tay khóa phát hành/khóa tải lên, không đổi khóa tùy tiện.
- [ ] Build trên Phạm11: APK để cài thử, AAB để nộp. Ghi package, phiên bản, API, checksum, commit; kiểm chữ ký và validate AAB bằng bundletool.
- [ ] Test thiết bị thật: múc, thả, nếm, lưu sổ qua khởi động lại; thử offline, ba công tắc âm thanh, chế độ tay trái/phải, điện thoại và tablet Android 16. Kiểm cài đè nếu cùng khóa; không gỡ bản có dữ liệu khi chưa được phép.
- [ ] Hoàn thiện nội dung vi-VN, icon, banner, ảnh game thật; xác nhận bản quyền tài sản; game miễn phí; quốc gia phân phối: chỉ Việt Nam.
- [ ] Chuẩn bị URL chính sách riêng tư công khai và đường dẫn trong app; rà Data Safety, quảng cáo, quyền truy cập và xếp hạng IARC. Đối tượng chính là trẻ 3 tuổi: chọn duy nhất nhóm “Ages 5 and under” và kiểm Families; không tự gán kết quả xếp hạng IARC.
- [ ] Tạo/điền listing nháp đúng tài khoản. Kiểm kết quả tải AAB, pre-launch report và yêu cầu riêng của Play Console. Chốt bản ký và bộ khai báo trước khi gửi duyệt công khai.

[Nguồn target API](https://support.google.com/googleplay/android-developer/answer/11926878) · [Android App Bundle](https://support.google.com/googleplay/android-developer/answer/9844279) · [Chuẩn bị xét duyệt](https://support.google.com/googleplay/android-developer/answer/9859455)

## Quyết định đã chốt ngày 21/12

- Chỉ phát hành ở Việt Nam, ngôn ngữ listing mặc định tiếng Việt (vi-VN). Không chọn tất cả quốc gia.
- Trẻ 3 tuổi là đối tượng thiết kế chính; chọn duy nhất “Ages 5 and under”. Đây là nhóm đối tượng mục tiêu, khác với xếp hạng nội dung do bảng hỏi IARC xác định.
- Kiểm bằng luồng dành cho trẻ chưa biết đọc: nút đủ lớn, thao tác kéo/thả có hướng dẫn hình, chạm nhầm có thể làm lại, không cần tài khoản, không có chat/mua hàng/quảng cáo nếu bản cuối xác nhận. Rà chia sẻ báo cáo lỗi theo Families; không để trẻ vô tình rời game hoặc gửi dữ liệu.
- Chưa áp dụng trên Play Console. [Hướng dẫn nhóm tuổi của Google](https://support.google.com/googleplay/android-developer/answer/9867159)
