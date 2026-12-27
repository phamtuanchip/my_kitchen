# Kiểm thử footer Android • #11

Chỉ dùng trên giả lập hoặc máy kiểm thử của người lớn. Phương án thử ở màn chơi được duyệt trong bình luận 8115419310. Không dùng bản này cho Play hoặc thay APK chính.

- `gradlew.bat assembleQaDebug` cho gói vn.edu.fiveminutes.bepmay.qa.test. `gradlew.bat assembleQaRelease` cho gói vn.edu.fiveminutes.bepmay.qa. Phải kiểm chữ ký trước khi phân phối.
- `gradlew.bat bundleOfflineRelease` cho vn.edu.fiveminutes.bepmay API 36. Kiểm manifest bằng bundletool và xác nhận không có quyền Internet hoặc SDK quảng cáo. Chỉ ký bằng khóa gốc.
- QA dùng Google Mobile Ads 25.6.0 với mã mẫu Android của Google. Đặt CHILD, G và npa=1 trước yêu cầu. Loại quyền AD_ID và AdServices. Không gắn thông tin nhân vật, sổ, tài khoản hay định danh vào yêu cầu. SDK bên thứ ba có thể xử lý dữ liệu mạng và thiết bị. Cần kiểm tra lưu lượng, chính sách Families và khai báo dữ liệu trước mọi dự định sử dụng thật.
- Mở app trên điện thoại và tablet ngang có mạng, đợi nhãn Test Ad. Không nhấn quảng cáo. Kiểm tra 48dp ngăn cách với hàng nút và 16dp dưới banner 320×50dp. Chơi và kéo thìa trong khung game. Điện thoại thấp dùng khung game co đều để giữ đủ 302dp chiều cao bố cục, tối thiểu 206dp hiển thị. Banner giữ nguyên kích thước.
- Mở lại khi mất mạng hoặc dưới 540×320dp. Kiểm tra game chiếm toàn bộ chỗ trống, không đợi quảng cáo. Khi tải lỗi, bỏ banner cho đến lần mở lại.
- Chưa có mua hàng, quảng cáo thật hay quy trình cấp quyền Remove Ads. Các quyết định phát hành thật vẫn theo DEV_GUIDE_MONETIZATION.md.
