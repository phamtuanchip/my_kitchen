> Từ 1.0.0 (12), applicationId là `vn.edu.fiveminutes.bepmay`. Cài mới song song với `vn.bepmay.asmr` (0.1.9). Không gỡ, xóa dữ liệu hoặc tự chuyển sổ của ứng dụng cũ. Giữ khóa ký gốc. Tên lớp Java không đổi. Kiểm tra package trong cả APK và AAB trước khi phát hành.

# Phát hành Bếp Mây ASMR
Dùng Python 3 để đóng gói theo build.sh. Trước khi phát hành, chạy `python3 tools/package_assets.py dist/Bep-May-ASMR.apk` trên APK đã ký và thử phát lời thoại trên Android khi tắt nhạc và ASMR.

1. Tăng cả `versionCode` và `versionName` trong AndroidManifest.xml; viết ghi chú `docs/vX.Y.Z.md`. Chờ job Android install and launch xanh. Khi có thiết bị thật, thử kéo/múc, nếm, lưu sổ và âm thanh.
2. Chuẩn bị JDK, Android SDK Platform 35 và Build Tools theo README. Lấy khóa ký riêng từ két lưu trữ của chủ repo, alias `bep-may`; đặt đường dẫn `BEP_KEYSTORE`, mật khẩu `BEP_KEY_PASS` trong môi trường cục bộ. Không đưa khóa hoặc mật khẩu vào GitHub, log hay asset.
3. Chạy `./release.sh prepare` để build, kiểm tra fingerprint và tạo Bep-May-ASMR-vX.Y.Z.apk và tệp SHA-256 trong `dist/`. So sánh checksum sau khi tải từ GitHub.
4. Đẩy mã lên `main`, rồi chạy `./release.sh publish` từ checkout sạch trùng HEAD trên GitHub để tạo tag và release có APK. Cũng có thể dùng **Draft a new release** trên GitHub: chọn tag và commit đúng, đính cả hai tệp, rồi publish. Không phát hành tệp ZIP mã nguồn làm bản cài.
5. Link cố định cho người chơi: [Trang tải bản mới nhất](https://github.com/phamtuanchip/my_kitchen/releases/latest).

## Khi app tự thoát
Nếu app đã khởi tạo và lưu được lỗi, mở lại sẽ thấy **Báo cáo lỗi trên máy** để đọc, xóa hoặc chia sẻ. Game không gửi log nền. Nếu app thoát trước khi thấy báo cáo, dùng Android Platform Tools từ máy tính được chủ thiết bị cho phép: kết nối ADB, mở app trên điện thoại, chạy `adb logcat -d -b crash`, rồi chỉ gửi khối có `vn.edu.fiveminutes.bepmay`. Kiểm tra và xóa thông tin nhạy cảm trước khi chia sẻ.
