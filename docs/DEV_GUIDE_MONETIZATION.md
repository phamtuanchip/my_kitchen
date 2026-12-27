# Dev Guide — AdMob + Remove Ads
**Bếp Mây ASMR / KING PLAY STUDIO — v1.0, 27/12/2026**

> Thiết kế và checklist triển khai, chưa bật quảng cáo thật, chưa tạo sản phẩm thanh toán thật, chưa nộp Play. Áp dụng cho Bếp Mây (Android Java/WebView, package `vn.edu.fiveminutes.bepmay`) và làm chuẩn tham khảo cho Bé Xinh Thời Trang (Flutter). Tách khỏi hotfix âm thanh #10. Ticket monetization: [#11](https://github.com/phamtuanchip/my_kitchen/issues/11).

## 1. Business model và dòng tiền

| Kênh | Ai trả tiền? | Tiền về đâu? |
|---|---|---|
| Google AdMob | Nhà quảng cáo trả cho lượt hiển thị hoặc tương tác hợp lệ (tùy đấu giá) | AdMob ghi nhận doanh thu nhà phát hành; thanh toán vào phương thức đã xác minh trong Payments |
| Google Play Billing | Phụ huynh mua Remove Ads một lần, không thuê bao | Google Play ghi nhận đơn hàng, trừ phí dịch vụ và các khoản liên quan theo hồ sơ; chi trả qua merchant payments profile |
| Google Ads | Nhà phát hành trả tiền để quảng bá app | Chi phí marketing, không phải doanh thu |

Bản Free vẫn có đầy đủ gameplay offline. Gói `remove_ads` là **one-time non-consumable**: mua một lần để không còn quảng cáo của app trên những thiết bị tương thích dùng cùng tài khoản Google Play sở hữu sản phẩm, không mất khi cài lại. Không gắn tính năng cơ bản hoặc phần thưởng cho trẻ với xem quảng cáo. Giá thật sẽ chốt riêng, hiển thị từ Play Billing theo thị trường; không hardcode giá vào app.

Ước lượng doanh thu quảng cáo: `impressions hợp lệ × eCPM / 1000`. Ví dụ 10.000 impressions và eCPM giả định 0,50 USD = 5 USD; đây chỉ là ví dụ toán học, không dự báo giá thực tế ở Việt Nam. Fill rate, hạn chế Families, thị trường, định dạng, mùa vụ và invalid traffic tác động lớn. Theo dõi impressions, fill/match rate, eCPM, doanh thu thực tế, retention và tỷ lệ Remove Ads. Ưu tiên trải nghiệm trẻ, không tối ưu bằng việc tăng click nhầm hoặc ép xem.

## 2. Đăng ký AdMob & nhận tiền

1. Vào [AdMob](https://admob.google.com) với **Google account chính chủ**. Nếu đã có AdSense/AdMob, kiểm tra tài khoản và payment profile hiện có, xử lý khôi phục hoặc xác minh trước khi tạo trùng. Không tạo tài khoản mới để né hạn chế.
2. Chọn đúng quốc gia cư trú (Việt Nam nếu hồ sơ pháp lý ở Việt Nam), loại tài khoản cá nhân/doanh nghiệp theo pháp nhân thực tế, tên pháp lý, địa chỉ, múi giờ/currency. Tên thương hiệu KING PLAY STUDIO không thay thế tên pháp lý. Đọc điều khoản và chủ tài khoản tự chấp thuận. Không bắt đầu chiến dịch Google Ads trả tiền.
3. Vào Payments: bổ sung payment details, xác minh danh tính/địa chỉ theo yêu cầu, thuế nếu cần, mã PIN nếu Google gửi. Chỉ nhập số tài khoản ngân hàng, beneficiary, SWIFT/BIC trong trang thanh toán chính thức. Không ghi thông tin tài khoản, OTP, credential vào Git, log, issue hay tài liệu.
4. Với USD, AdMob thường cho chọn phương thức khi đủ 10 USD và ngưỡng chi trả là 100 USD (hoặc ngưỡng theo currency thực tế). Thường khởi tạo chuyển khoản khoảng ngày 21 tháng sau nếu đạt ngưỡng và không hold. Nếu chưa đủ, cộng dồn. Với Việt Nam kiểm tra phương thức wire transfer thực tế trong Payments; ngân hàng nhận ngoại tệ có thể tính phí/chuyển đổi. Không mặc định cần Payoneer. Ưu tiên tài khoản ngân hàng đúng tên pháp lý và xác nhận được nhận chuyển tiền quốc tế.
5. Google Play Billing có **payments profile khác** với doanh thu ads. Trong Play Console, Manage account → Play apps settings → Monetization/Payments profile, thêm tài khoản ngân hàng và hoàn tất các xác minh theo giao diện. Google Play thường bắt đầu trả doanh số tháng trước vào ngày 15; wire transfer có ngưỡng tối thiểu 100 USD tại các thị trường áp dụng và thời gian ngân hàng xử lý riêng. Phí dịch vụ Play thay đổi theo chương trình, thị trường; kiểm tra biểu phí và đăng ký tier hợp lệ (ví dụ 15% cho 1 triệu USD đầu tiên/năm nếu đủ điều kiện). Không coi giá bán lẻ là doanh thu ròng.

Nguồn: [Sign up](https://support.google.com/admob/answer/7356219), [payment details](https://support.google.com/admob/answer/12835021), [ngưỡng AdMob](https://support.google.com/admob/answer/2772208), [AdMob payment timeline](https://support.google.com/admob/answer/2772140), [wire transfer](https://support.google.com/admob/answer/3372975), [Play payout](https://support.google.com/paymentscenter/answer/7159355), [Play bank account](https://support.google.com/googleplay/android-developer/answer/7161440), [Play service fee](https://support.google.com/googleplay/android-developer/answer/112622).

## 3. Thiết lập app & ad unit

- AdMob → Apps → Add app → Android; chọn **Unpublished** khi app chưa có trên store. Mỗi app dùng đúng App ID và ad unit riêng. Sau khi có listing public, link đúng package/app store listing và chờ app readiness review; chưa duyệt có thể bị giới hạn.
- AdMob App ID (dùng cấu hình SDK) khác Publisher ID (chủ inventory), ad unit ID (vị trí ads), Android applicationId (package) và Google Play product ID (SKU). Không tái sử dụng ad unit giữa hai app. Dùng biến cấu hình/flavor môi trường và không commit credential/purchase token.
- Tạo ad unit chỉ sau khi chọn UX. Giai đoạn đề xuất: một banner không che màn hình ở **khu dành cho phụ huynh**, không đặt cạnh nút kéo/chạm; không interstitial bất ngờ, không rewarded ads, không app-open ads. Không ép trẻ xem để chơi, không quảng cáo lẫn nút chức năng, không quảng cáo trong lúc ăn/thay đồ. Đây là thiết kế thận trọng, không mặc định được duyệt.
- Đăng ký website nhà phát triển trên store listing; đặt `https://<developer-domain>/app-ads.txt` (đường dẫn gốc theo quy tắc crawler). Dùng đúng dòng do AdMob cung cấp, không đoán hoặc tái dùng publisher ID của người khác. Sau khi public listing, kiểm app-ads.txt từ Internet, yêu cầu verify app và kiểm trạng thái AdMob.
- Phát triển chỉ dùng Google demo ad units chính thức hoặc registered test devices. **Không click/tự tạo impressions quảng cáo thật**, không bot/tài khoản test chạy quảng cáo thật. Live ads chỉ bật khi đã nghiệm thu, Play/AdMob duyệt và có quyết định của owner.
- Tài liệu: [Add app](https://support.google.com/admob/answer/9989980), [App readiness](https://support.google.com/admob/answer/10564477), [app-ads.txt](https://support.google.com/admob/answer/9363762), [ownership verification](https://support.google.com/admob/answer/14538460), [test ads](https://developers.google.com/admob/android/test-ads).

## 4. Families & privacy: cổng bắt buộc trước quảng cáo

Bếp Mây dành cho trẻ nhỏ (đã xác định mục tiêu 5 tuổi trở xuống), Bé Xinh hướng tới 4–10 tuổi. Chọn đúng nhóm tuổi thực tế, không khai sai để tránh Families, không giả định khu phụ huynh cho phép bỏ các yêu cầu child-directed.

- Chỉ tích hợp phiên bản Mobile Ads SDK có tên trong [Families self-certified SDK program](https://support.google.com/googleplay/android-developer/answer/9900633); kiểm tra phiên bản cụ thể ngay thời điểm code/release. Không bật mediation bên thứ ba chưa self-certified; giai đoạn đầu không mediation.
- Cấu hình toàn bộ request là child-directed/CHILD theo API hiện hành của SDK **trước** lần khởi tạo và ad request đầu; mức nội dung phù hợp trẻ nhỏ (ví dụ G nếu API/chính sách phù hợp), không personalized/interest-based ads, remarketing hoặc truyền Advertising ID. Kiểm tra Android manifest hợp nhất: bỏ quyền AD_ID không cần thiết, audit các quyền và network SDK phát sinh. Không dựa vào một flag thay cho đầy đủ compliance; xác minh network/manifest thực tế.
- Không thu tên, email, vị trí, ảnh, giọng nói, identifier, analytics hoặc đặc điểm hành vi trẻ để quảng cáo; không đặt ad view trong WebView gameplay có thể truy cập dữ liệu. Bé Xinh có lựa chọn ảnh lấy màu: xử lý offline, không truyền ảnh hoặc metadata ra ngoài. Không tích hợp SDK chưa được phép xử lý dữ liệu trẻ.
- Khu phụ huynh có bước xác nhận người lớn thích hợp (không khuyến khích trẻ khai sai tuổi), ưu tiên cơ chế xác thực thiết bị/parent gate; không lưu PIN trẻ hoặc thông tin thẻ. Nút mua, giá, restore, hỗ trợ ở khu phụ huynh, không dùng lời dụ hoặc áp lực.
- Cập nhật chính sách riêng tư công khai và liên kết trong app, khai `Contains ads`, Data Safety dựa trên SDK/traffic **thực tế** (không nói “no data collected” chỉ vì game offline), Target audience, Families, IARC và các khai báo thương mại. Không publish nếu thiếu quyền dùng SDK/tài sản, tuổi, privacy hoặc các yêu cầu consent pháp lý thị trường.
- App phải chơi được không mạng, không quảng cáo có sẵn, timeout, lỗi SDK, Play Store/Billing unavailable. Không quảng cáo phủ hoặc phá chơi. Giữ luồng tắt âm, accessibility và tablet.

Nguồn: [Families policy](https://support.google.com/googleplay/android-developer/answer/9893335), [AdMob Families](https://support.google.com/admob/answer/6223431), [Android targeting](https://developers.google.com/admob/android/targeting), [app content](https://support.google.com/googleplay/android-developer/answer/9859455), [data privacy strategy](https://support.google.com/admob/answer/11402075).

## 5. Kỹ thuật AdMob & entitlement trong app

### 5.1 Thành phần đề xuất
- Bếp Mây: chuyển/đồng bộ build Gradle chính thức để hỗ trợ SDK, native Android kiểm soát quảng cáo, không nhúng ad vào script game; không mở JavaScript bridge tùy tiện. Kiểm package và target API >=36, ký đúng khóa. Đặt ad container native riêng khỏi game WebView.
- Bé Xinh: Flutter dùng plugin `google_mobile_ads` và `in_app_purchase` hoặc bridge chính thức phù hợp với SDK hiện hành; kiểm plugin kéo đúng SDK self-certified và Play Billing phiên bản được hỗ trợ. Không tải ads trong web build, APK test mặc định tắt quảng cáo thật.
- `EntitlementService`: nguồn sự thật buy/restore/revoke; cache local chỉ để UX offline, không thay thế xác minh Google. Trạng thái `UNKNOWN`, `FREE`, `PENDING`, `OWNED` với trạng thái trước đó, `REVOKED`. Mọi transition idempotent. Dữ liệu game và trạng thái monetization riêng.
- `AdController` / `AdPolicy`: duy nhất một điểm kiểm tra trước initialize/request/load/show/refresh. Chỉ được phép khi trạng thái FREE được xác nhận, có mạng, vị trí phụ huynh hợp lệ, đúng consent/child config, environment test hoặc live đã duyệt. Nếu chưa biết, lỗi, offline, đang mua/restore hoặc owned: **fail closed, không quảng cáo**. Không track trẻ trong analytics.
- Khi `OWNED` ngay lập tức remove ad view, cancel refresh/destroy banner, clear ads preloaded, dismiss ad theo API cho phép, chặn callbacks đến muộn/race. Không khởi tạo hoặc gửi ad request ở startup trước entitlement; kiểm cả auto-init của SDK, manifest provider và startup network trace. Nếu SDK vẫn thực hiện traffic ngoài ý muốn, đổi thiết kế/cấu hình trước release.

### 5.2 Mua Remove Ads — triển khai theo giai đoạn sau
1. Play Console → Monetize with Play → Products → One-time products. Tạo ID `remove_ads` (đề xuất, không đổi sau khi phát hành), one-time/non-consumable; thiết lập title/description/price/availability, không thuê bao, không đăng ký tự động. Dùng draft/test trước.
2. App kết nối BillingClient (Android) hoặc `in_app_purchase` (Flutter). Query ProductDetails và giá bản địa từ Play. Bật pending purchases theo phiên bản SDK được chọn, lắng nghe PurchasesUpdatedListener/purchaseStream; hiển thị nút mua trong khu phụ huynh.
3. Khi người lớn xác nhận, launch BillingFlow bằng ProductDetails thực. Google hiển thị UI mua, xử lý xác thực người thanh toán. App không đọc/giữ thông tin thẻ, không tự thanh toán hoặc tự mở purchase flow khi trẻ chơi.
4. `USER_CANCELED`/lỗi: không cấp quyền, quay lại UI rõ ràng. `PENDING`: hiển thị chờ thanh toán, không grant; không ép thử lại hay mua lần hai. `PURCHASED`: xác minh package, product ID, token, trạng thái, token chưa bị dùng sai và quyền sở hữu. Khuyến nghị backend xác minh qua Play Developer API `purchases.productsv2.getproductpurchasev2`; giữ credential API server-side, tuyệt đối không ship service-account key trong APK. Không lưu thông tin cá nhân trẻ. Nếu MVP client-only offline, cần ghi rõ tradeoff chống gian lận, validate qua BillingClient và chỉ phát hành sau phê duyệt kiến trúc; không coi boolean local là chứng minh thanh toán.
5. Grant `OWNED` idempotent và chặn ads tức thì sau xác minh hợp lệ. Acknowledge giao dịch (ưu tiên backend; nếu client-only thì BillingClient acknowledgePurchase / Flutter completePurchase), kiểm `isAcknowledged`; phải hoàn tất trong 3 ngày từ PURCHASED để tránh tự động hoàn tiền. **Không consume** gói Remove Ads. Nếu thất bại tạm thời, retry an toàn, không grant/ack token sai; quy trình xử lý giao dịch không hợp lệ theo tài liệu Google.
6. Lưu trạng thái entitlement đã xác minh, cache offline có giới hạn chính sách; không ghi token vào log/analytics hoặc share. App vẫn chơi offline; khi offline/không xác định trạng thái luôn tắt ads. Có đường truy cập Restore Purchases cho phụ huynh; queryPurchasesAsync(ProductType.INAPP) hoặc Flutter restorePurchases ở startup/onResume/reconnect/restore. Cùng tài khoản Google Play, product chưa bị thu hồi → phục hồi quyền, không mua lại. Tài khoản khác không tự thừa hưởng. Không cho purchase lại nếu item owned.
7. Sau refund/revoke/chargeback: lấy trạng thái mới từ Play; nếu backend nhận RTDN (Pub/Sub) thì xử lý idempotent, truy vấn API xác minh, Voided Purchases API. Từ OWNED sang REVOKED/FREE chỉ khi có bằng chứng quyền đã bị thu hồi, không làm mất game/sổ/album. Lỗi mạng hoặc query thất bại không đồng nghĩa revoked, giữ trạng thái an toàn/no ad. Cho phụ huynh thông báo rõ, không SPAM.
8. Không phát hành feature mua thật khi account merchant/Play policy chưa hoàn tất. Dùng Play Console license tester, internal testing, Test card (always approves/declines), delayed pending tests. Không mua bằng tiền thật để làm test.

```text
Startup → check cached + refresh Play entitlement → if UNKNOWN/error/offline, no ads
FREE (verified) + parent area + child-policy OK + approved ads environment → request test/live ad
Parent chooses Remove Ads → Play Billing UI → PENDING or PURCHASED or CANCELLED
PURCHASED → verify purchase → OWNED → block all ad requests and remove existing ads
                       → acknowledge exactly once (retry safely)
Next launch/reinstall/same Play account → query owned INAPP → restore OWNED → no ads
Confirmed refund/revocation → refresh entitlement → FREE; only eligible ads later
```

Nguồn: [Integrate Billing](https://developer.android.com/google/play/billing/integrate), [one-time lifecycle](https://developer.android.com/google/play/billing/lifecycle/one-time), [security](https://developer.android.com/google/play/billing/security), [RTDN](https://developer.android.com/google/play/billing/rtdn-reference), [license tester](https://developer.android.com/google/play/billing/test), [Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738).

## 6. Test plan & release cổng kiểm

| Case | Kỳ vọng |
|---|---|
| Free chưa đăng nhập Play, offline, pending, lỗi connection | Chơi đủ tính năng, không ads ngoài vùng cho phép; không crash |
| Free đã xác nhận, cha mẹ vào khu phụ huynh | Chỉ test banner phù hợp, không che gameplay; đóng khu thì dừng refresh |
| Child-directed SDK setup | AAID không truyền, Families-certified phiên bản đúng, không personalized/remarketing; audit manifest và network |
| SDK lỗi/fill = 0/timeout, xoay màn hình/tablet/phone, background | Không treo, không blank hoặc bắt xem ads; audio/drag/album bình thường |
| Buy success via Play test card | Verify, OWNED, acknowledge một lần, ad view biến mất, không request/load/show/refresh mới |
| Cancel/decline/pending then decline | Không cấp quyền; rõ trạng thái, không mua lại tự động |
| Pending then purchased/kill app/connection lost ngay sau purchase | Restore/query thành công, acknowledge đúng hạn, không cấp quyền trùng |
| Restore sau reinstall thiết bị khác cùng tài khoản Play | Quyền Remove Ads khôi phục, không trả lần nữa; thiết bị khác account không tự cấp |
| Refund/revocation thật giả lập/license tester/API mock | Refresh trạng thái, không cấp khi revoked; không làm mất dữ liệu game |
| Không mạng sau khi đã mua, response backend lỗi | Tắt ads vẫn hoạt động, không flash quảng cáo khi startup |
| Bếp Mây regression sau ăn, đổi 3 nhân vật, thìa/đĩa, tắt âm | Giữ game và phản hồi giọng nói như hotfix |
| Bé Xinh ảnh riêng tư, chọn trang phục/album, thay đổi màn hình | Không upload ảnh, không chia sẻ dữ liệu với SDK, web build không ads |
| Phát hành | APK + AAB signed, package/versionCode đúng, API >=36, bundletool validate, CI/test, checksum, nghiệm thu actual/emulator khai trung thực |

## 7. Checklist công việc, thứ tự phát hành

- [ ] Sửa regression Bếp Mây #10, release APK ký đúng khóa cho người dùng thử.
- [ ] Hoàn thành Dev Guide này + ticket từng app; xác nhận UX monetization, pricing và có cần backend, không ưu tiên ads hơn gameplay.
- [ ] Chuẩn bị bản Play ổn định, AAB ký non-debug, API 36+, package/locale/listing/media, kiểm thử tablet thật nếu có; chính sách riêng tư/Data Safety/IARC/Families; kiểm tài khoản Google Play/production eligibility, không đoán quyền.
- [ ] AdMob account/payment setup, app unpublished & test ad units, POC ad controller bằng test ads, no real traffic; cập nhật tuyên bố, network/manifest audit. App-ads.txt/website và app readiness sau store listing.
- [ ] Làm Remove Ads sau theo ticket: create draft product, purchase/restore/ack/revoke; test kho nội bộ/Play Billing Lab, không thanh toán tiền thật. Khi đã chốt thì mới chọn giá, merchant profile, live product/publish.
- [ ] Gộp PR sau test, nghiệm thu/đóng ticket, release incremental signed APK/AAB. Không tự upload live ad/merchant data hoặc publish cho đến khi cửa tài khoản và policy đủ.

Các phiên bản SDK và chính sách có thể thay đổi; xác minh trực tiếp nguồn Google nêu trên theo ngày triển khai. Tài liệu này không phải hồ sơ pháp lý cuối cùng. Không lưu tài khoản, khóa hoặc dữ liệu cá nhân trong repo.
