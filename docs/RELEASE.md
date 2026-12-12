# Phát hành Bếp Mây ASMR
1. Tăng cả `versionCode` và `versionName` trong AndroidManifest.xml; viết ghi chú `docs/vX.Y.Z.md`. Chờ job Android install and launch xanh. Khi có thiết bị thật, thử kéo/múc, nếm, lưu sổ và âm thanh.
2. Chuẩn bị JDK, Android SDK Platform 35 và Build Tools theo README. Lấy khóa ký riêng từ két lưu trữ của chủ repo, alias `bep-may`; đặt đường dẫn `BEP_KEYSTORE`, mật khẩu `BEP_KEY_PASS` trong môi trường cục bộ. Không đưa khóa hoặc mật khẩu vào GitHub, log hay asset.
3. Chạy `./release.sh prepare` để build, kiểm tra fingerprint và tạo APK + tệp SHA-256 trong `dist/`. So sánh checksum sau khi tải từ GitHub.
4. Đẩy mã lên `main`, rồi chạy `./release.sh publish` từ checkout sạch trùng HEAD trên GitHub để tạo tag và release có APK. Cũng có thể dùng **Draft a new release** trên GitHub: chọn tag và commit đúng, đính cả hai tệp, rồi publish. Không phát hành tệp ZIP mã nguồn làm bản cài.
5. Link cố định cho người chơi: [Tải APK mới nhất](https://github.com/phamtuanchip/my_kitchen/releases/latest/download/Bep-May-ASMR.apk).
