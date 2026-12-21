# Hồ sơ phát hành Google Play · Bếp Mây ASMR

Trạng thái: chuẩn bị, chưa nộp Google Play.

- [Nội dung store listing vi-VN](store-listing.vi-VN.md)
- [Checklist và cổng nghiệm thu](release-checklist.md)
- [Dự thảo chính sách riêng tư](privacy-draft.vi-VN.md)

Lưu trạng thái bản phát hành, phiên bản, checksum và kết quả test ở đây; không commit khóa ký, mật khẩu, dữ liệu cá nhân hay tệp chẩn đoán thật.

## Bản build thử

- [Nhánh build APK/AAB](https://github.com/phamtuanchip/my_kitchen/tree/prep/google-play-android-bundle), commit `f82bb3983498b06ee55e128e0bb3f5117efcb71b`. Build trên Phạm11.
- Ứng viên `0.1.7` / `versionCode=8`, `vn.bepmay.asmr`, min API 23, target API 36. AAB đã qua kiểm cấu trúc với Bundletool; chưa ký và chưa tải lên Google Play. Code 8 chưa được đối chiếu với lịch sử Play Console.
- APK thử dùng ID `vn.bepmay.asmr.test` và chữ ký debug riêng; không cài đè bản chính thức. Chưa xác nhận chạy trên tablet thật.
