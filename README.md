# Bếp Mây ASMR
Game Android tablet ngang, offline. Bốn nhóm món, 20 món nếm được, kéo muỗng vào tô rồi sang đĩa; cho Mây nếm bằng kéo-thả hoặc nút Nếm thử. Món đã nếm tự vào sổ; bấm ☆ vào món thích và mở bộ lọc ★ để tìm lại. Nút Gợi ý món giúp chọn một món khác khi bé chưa biết múc gì; bé vẫn tự nếm. Nhạc nền offline và âm thanh ASMR có công tắc riêng; mọi nhóm mở sẵn. Không cần tài khoản hoặc mạng.
 
## Build
Cài Android SDK Platform 35 và Android Build Tools 35, Java JDK 17/21, zip. Trỏ ANDROID_JAR đến platforms/android-35/android.jar; trỏ ANDROID_BUILD_TOOLS đến build-tools/35.0.0. Dùng keystore riêng qua BEP_KEYSTORE và mật khẩu qua biến môi trường BEP_KEY_PASS. Tạo khóa RSA 3072 với alias bep-may nếu chưa có; dùng lại khóa gốc để cài đè bản cũ. Chạy ./build.sh. Mã nguồn không kèm khóa ký.
 
## Kiểm thử
Chạy node --check assets/game.js; chạy python tests/test_game.py với Playwright và CHROMIUM là đường dẫn Chromium. Bài test dùng touch thật thông qua CDP trong Chromium, không phải Android emulator. apksigner verify --verbose --print-certs dist/Bep-May-ASMR.apk kiểm tra chữ ký. Dùng tablet Android với Android System WebView cập nhật. Chưa xác minh cài/chạy trên thiết bị Android thật.

## Cài trên Android
Mở [bản phát hành mới nhất](https://github.com/phamtuanchip/my_kitchen/releases/latest). Xem [quy trình release](docs/RELEASE.md).
Dùng file .apk đã ký, không dùng ZIP mã nguồn. Nếu Android báo chữ ký xung đột với bản thử 0.1.0, bản 0.1.1 dùng khóa mới và không thể cài đè bản cũ. Việc gỡ bản cũ sẽ mất sổ món đã lưu trên thiết bị.
