# Phú lớn lên — thư mời tốt nghiệp

Một phim ngắn gần 3 phút kể chuyện Phú từ lúc chào đời ở làng Phương Nhị tới ngày tốt nghiệp UTT 26/12/2026. Phim có 16 chương, mỗi chương dựng bằng một style motion design khác nhau, và kết bằng tấm thiệp mời. Phim không có giọng đọc: hình kể chuyện, phụ đề chỉ đỡ thêm.

Mười style lấy từ bộ prompt [mg-styles-15](https://github.com/Vincentwei1021/mg-styles-15) của Vincentwei1021 (giấy phép MIT). Mỗi chương đó bám theo mục "Signature features and key techniques" trong prompt của style, và được soát lại bằng `rubric.md` của chính bộ prompt.

Chương 3, 7, 8, 11 và 15 dựng theo năm style của [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab): "Memphis Diorama by EianLu, in Lemo-Opuscar by Lemomo (LemoLab)" "Manga Panels" và "Sci-Fi Sitcom Toon" (chương 3; dàn nhân vật, cánh cổng và đạo cụ đều tự nghĩ ra, không mượn của phim nào). Chương 11 theo "Low-poly Isometric Island", chương 15 theo "CRT ASCII Terminal". Năm file `STYLE.md` được đọc và làm theo, có chỉnh cho hợp phim này (xem mục "Hai chương Lemo-Opuscar và model 3D"); tài liệu của Lemo-Opuscar theo giấy phép [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Code và hình ở đây viết mới, không chép code hay hình của thư viện đó.

Toàn bộ hình là SVG vẽ bằng code nên phóng to vẫn nét. Ở hai chương trên, sân trường, dãy nhà, bàn học, xe khách là model 3D dựng bằng [sculta](https://github.com/wrong-nebula/sculta) rồi chiếu ra SVG từng khung. Âm thanh và nhạc đều tổng hợp bằng WebAudio, không dùng file nào.

## Chạy

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # kiểm tra kịch bản, máy quay, chuyển cảnh, chuyển động con rối
npm run build
npm run models  # dựng lại model 3D từ models/phim.sculta (chỉ cần khi sửa file đó)
```

- `/chill?to=Lan&goi=chị&xung=em`: game mời dự lễ "Gió cuốn mất mũ" trên hòn đảo 3D (xem mục cùng tên).
- `/?to=Lan`: tên khách hiện trên thiệp ("Kính mời: Lan").
- `/?from=liquid`: phát từ đầu một chương (dùng `id` trong bảng dưới).
- `/?s=toon&lt=4.1`: dừng hình ở giây 4,1 của một chương. `/?t=42`: dừng hình ở giây 42 của cả phim.
- `/?sheet=1`: bảng 16 chương, mỗi chương một khung đại diện.

## 16 chương

Phú (áo cam UTT, tóc mái lệch có chỏm) là cùng một con rối SVG ở mọi chương; chỉ "da" đổi theo style (`SkinCtx` trong `app/paper.tsx`). Chương 2 tới 5 là phần mơ mộng: giấc mơ bắt đầu trên đống rơm, rồi đi qua ba cảnh viễn tưởng trước khi mẹ gọi dậy.

| # | `id` | Chương | Style (mg-styles-15) | Diễn biến và kỹ thuật chính |
|---|---|---|---|---|
| 1 | `birth` | Làng Phương Nhị, 2004 | Collage / Cut-out | Bản đồ làng dán từng mảnh, kéo cắt theo đường chấm, bàn tay in nửa tông đập mảnh giấy xuống, dải giấy xé làm tựa; mảnh dán giật 6 lần một giây |
| 2 | `boil` | Giấc mơ bắt đầu | Frame-by-Frame · Line Boil | Nét chì "sôi" 8 lần một giây, hình chạy 12 khung; khung nhoè khi máy bay giấy vụt qua, co giãn khi ngồi phịch xuống |
| 3 | `toon` | PHÚ 3000 | Sci-Fi Sitcom Toon (Lemo-Opuscar) | Cánh cổng xanh bạc hà nhả ra chiến đấu cơ PHÚ 3000 (khối tròn xoay dựng bằng sculta), ba đĩa bay bắt con trâu; cận cảnh trùm đĩa, cận cảnh Phú gạt cần, ba phát la-de, nhớt nổ, người ngoài hành tinh bung dù, trâu rơi lên lưng máy bay. Nét viền dày sôi 12 lần một giây, màu phẳng hai sắc, phụ đề có nhãn tên, nhãn VT323 |
| 4 | `hud` | Dò tìm tương lai | Cyberpunk HUD / FUI | Buồng lái: địa cầu khung dây quay tới Việt Nam, ra-đa, số nhảy, chữ gõ từng ký tự; ngoặc khoá co lại rồi cả màn hình lật sang cam báo động, toạ độ N20°59′ E105°48′ |
| 5 | `bubble` | Bay trong mơ | Dreamy Bubble (tự đặt) | Phú nổi lên trong một quả bong bóng, bong bóng vỡ thì dang tay bay; đất trôi về sau theo ba lớp đồi. Trôi ngang qua: diều, ô tô đồ chơi chạy trên sống đồi, bi ve nảy, mèo, gấu bông, rô-bốt, vịt cao su và một đứa bạn trong bong bóng, tàu lượn siêu tốc lộn vòng giữa trời. Bong bóng viền óng ánh cầu vồng, cảnh rõ nét không làm mờ; mẹ gọi thì bong bóng vỡ từng quả |
| 6 | `morph` | Lớn lên | Shape Morph | Trăng → thuyền giấy → diều → bút chì → cặp sách → trường → ô vuông "Lớp 1"; hình xoay và bẹp 12% giữa chừng, màu chuyển dần, nền đổi bằng mảng màu loang; số tuổi chạy từ 3 tới 6 |
| 7 | `memphis` | Trường Hồng Dương | Memphis Diorama (Lemo-Opuscar) | Sa bàn sân trường 3D trong khung giấy mép hạt, máy quay lượn chậm dần; mỗi tiếng trống một ô cửa lớp sáng đèn; hè về, dãy nhà nhún một cái rồi sóng phượng lan ra từ cửa trường |
| 8 | `manga` | THPT Nguyễn Du, 12A2 | Manga Panels (Lemo-Opuscar) | Trang manga đen trắng, mỗi phách một ô lên mực; ô im lặng thì mọi nét ngừng sôi; hai trang gộp một với chữ "ĐI!!!" đập xuống từng chữ; xe khách 3D lao qua; màu cam chỉ nằm trên áo Phú |
| 9 | `flat` | Giấy báo trúng tuyển | Flat Vector | Hình cơ bản bật ra có vượt đà, lệch nhau 3 khung; người đưa thư; cắt cảnh bằng mảng màu loang |
| 10 | `line` | Lên Hà Nội, 21 km | Line Art | Một nét vàng liền không nhấc bút, máy quay bám đầu bút; cuối đường nét thành mảng cam, rồi lùi ra thấy cả chặng |
| 11 | `island` | Triều Khúc | Low-poly Isometric Island (Lemo-Opuscar) | Đảo ô lục giác giữa biển nhiều mặt, ống kính trực giao xoay chậm và thu phóng thuần. Ô đất trồi khỏi mặt nước có vòng sóng, nhà rơi xuống rồi nhún, mái rơi sau, cây bật ra, toà 54 Triều Khúc rơi sau cùng. Tô phẳng theo từng mặt, không nét viền; mặt trời hạ dần đổi màu từng mặt, đêm xuống cửa sổ và đèn đường sáng từng ô; rồi mây ít mặt kéo tới, mưa, nước dâng nuốt bãi cát |
| 12 | `liquid` | Vịnh Triều Khúc | Liquid Motion | Khối nước dính có cổ nối, đầu sóng phồng lệch pha, chữ nổi lên còn nhỏ giọt; Phú lội rồi bơi tới lớp |
| 13 | `pixel` | Những năm ở UTT | Pixel Art | Khảm ô 8 đơn vị, màn hình đèn hình; nhận chức lớp trưởng, đánh trùm Môn Lập Trình C, chạy vũ trang về nhì |
| 14 | `sticker` | Phú bằng số liệu | Sticker Explainer | Hình dán viền trắng trên một tấm bìa lớn, máy quay trượt giữa bốn bảng: cần gì, 16 năm, 21 km, các môn học; chốt bằng con số 22 |
| 15 | `crt` | Đêm Noel 25/12 | CRT ASCII Terminal (Lemo-Opuscar) | Màn hình đơn sắc hổ phách, lưới 64 cột: bật nguồn (chấm, vạch, khung), máy gõ lệnh, cây thông in ra từng hàng bằng ký tự theo độ đậm, quả châu nhấp nháy, tuyết rơi từng ô, Phú bằng ký tự vẫy tay. Ngôi sao là thứ duy nhất đổi sang màu thứ hai; cuối chương đẩy cỡ chữ vào ngôi sao cho tới khi thấy nó làm bằng dòng "26/12 TỐT NGHIỆP". Phụ đề là dải LOG ở đáy màn |
| 16 | `aurora` | Lễ tốt nghiệp | Aurora & Glassmorphism | Quầng sáng trôi chậm, thẻ kính mờ, thấu kính phóng to ngày 26 trên tờ lịch; thiệp mời bằng kính, đứng yên lặp vô hạn |

Giữa hai chương là một nhát cắt thẳng nấp sau lớp chuyển cảnh làm bằng chất liệu của style sắp tới (`app/trans.tsx`): giấy xé, cánh cổng xoáy, vạch quét, loé trắng, vầng trăng nuốt khung, khung giấy khép lại quanh một cái lỗ, vệt mực quét kín trang, dải màu phẳng, chấm bút, ô hình thoi, sóng nước, ô điểm ảnh, miếng dán đập kín khung rồi bị bóc đi, quầng sáng.

Mỗi lớp chuyển cảnh có một tiếng riêng (`tr-…` trong `app/sound.ts`), cũng làm từ chất liệu của style sắp tới: cánh cổng mở, máy quét, mộc cầm rải lên, tiếng cọ mực rồi một cú đập, mộc cầm xếp gạch, sóng ập, hợp âm 8-bit, tiếng bóc keo… Tiếng bắt đầu cùng lúc lớp phủ che cảnh cũ, đỉnh rơi đúng nhát cắt.

Nhân vật: ở chương cắt dán, Phú là con rối bìa có khớp đinh tán. Ở các chương còn lại, tay chân là ống mềm uốn cong liền (không gãy ở khuỷu), thân và áo lễ phục vẽ bằng đường cong; nét viền, mắt, má theo da của từng style.

Lúc mở phim, 14 ô sau còn úp: mỗi ô chỉ ghi số chương, tên chương và tên style, để tấm thiệp ở ô cuối không lộ trước. Khi phim kết và máy quay lùi ra, cả 15 ô mới hiện đủ hình.

Trang truyện là một cuộn phim nằm ngang 16 ô. Mở đầu máy quay lướt ngang cả cuộn (mỗi ô đứng ở khung đại diện) tới ô cuối, quay về ô 1 rồi đẩy vào. Hết chương 16 máy quay lùi ra cho thấy mấy ô cuối cuộn rồi quay về tấm thiệp. Thanh dưới chỉ còn năm, tên chương và phụ đề (không ghi tên style).

## Hai chương Lemo-Opuscar và model 3D

`models/phim.sculta` là kịch bản [Sculta-Pipe](https://github.com/wrong-nebula/sculta): dãy nhà ba tầng góc bo tròn có chín ô cửa vòm khoét lõm, tháp đồng hồ mái vòm tròn xoay, cổng vòm, đài phun nước, cột đèn, cổng, hàng rào, trống trường, mặt tiền THPT, bàn học, xe khách. `npm run models` chạy sculta ở chế độ strict (lưới phải kín), rồi gói đỉnh, mặt, cạnh thành `app/models.gen.json`. `app/solid.ts` chiếu các khối đó ra đường SVG mỗi khung: mặt trên, mặt nắng, mặt khuất mỗi loại một màu phẳng, nét viền ở mép ngoài và nếp gấp, bóng đổ cứng xuống sân. Không dùng WebGL hay three.js, nên hai chương này vẫn là SVG như phần còn lại. sculta chỉ tạo lưới tĩnh, không có khung xương: chuyển động là dời, xoay, nhún từng khối và lượn máy quay.

Chương 3, 5, 7 và 11 chạy đủ khung của màn hình (cờ `smooth` trong `script.ts`), các chương khác vẫn 24 khung một giây. Chiến đấu cơ và đĩa bay của chương 3 (`f_*`, `u_*`) là mặt tròn xoay (`revolve`), `solid()` nhận thêm hạt giống `boil` để nét viền khối 3D "sôi" như nét vẽ tay.

Con rối SVG dùng chung (`app/paper.tsx`): mắt to hai đốm sáng, lông mày, miệng có răng và lưỡi, cổ áo, ngón cái, mảng bóng mép cứng trên mặt và thân (tắt bằng `flat` của `Skin`), tự chớp mắt và thở theo `Clock`; kiểu mắt `toon` (tròng trắng to, con ngươi tí xíu) dành cho chương 3. Khoá hình `track()` chạy liền khung, không còn giật 12 tư thế một giây.

Chỗ đã chỉnh so với `STYLE.md`:

- Memphis Diorama: dòng chữ dưới khung chỉ có tiếng Việt (bản gốc là song ngữ Trung – Anh). Nét viền vẽ theo cạnh của lưới chứ không phải lớp hậu kỳ. Bóng chỉ đổ xuống mặt sân, không đổ lên vật khác. Đêm, đèn và cắt lớp không dùng tới.
- Manga Panels: chiều đọc là trái sang phải vì chữ là tiếng Việt. Màu điểm là cam UTT thay cho đỏ son. Nhân vật vẫn là con rối vẽ bằng code của phim (bản gốc yêu cầu hình do máy tạo ảnh vẽ), in lại bằng mực, chấm tông và mắt manga.

## Chi tiết thật đã tra cứu

| Chi tiết | Dùng ở đâu | Nguồn |
|---|---|---|
| Cam UTT `#F69322` và biểu tượng hai nhịp cầu (`UttLogo`) | áo Phú, giấy báo, nét cuối chương 10, cổng trường, thiệp | banner trên utt.edu.vn |
| UTT ở số 54 Triều Khúc, phường Thanh Liệt | HUD khoá mục tiêu, biển địa chỉ, thiệp mời | utt.edu.vn |
| Toạ độ N20°59′ E105°48′ | HUD khoá mục tiêu | OpenStreetMap (54 Triều Khúc) |
| "Vịnh Triều Khúc" mỗi mùa mưa | chương 12 | vietnamnet.vn |
| Làng Phương Nhị: QL 21B chạy bắc–nam cách chừng 0,5 km về phía tây, sông Đáy 3,6 km phía tây, sông Nhuệ 5,5 km phía đông, đường liên thôn Ngô Đồng – Ba Dư – Phương Nhị xuyên qua làng | bản đồ làng (không theo tỉ lệ) | OpenStreetMap, đo từ THCS Hồng Dương (20.7959, 105.7838) |
| Xã Hồng Dương cũ nay thuộc xã Dân Hòa (từ 1/7/2025) | dòng chú dưới bản đồ làng | muaban.net (trang tra cứu, chưa đối chiếu Nghị quyết 1656/NQ-UBTVQH15) |
| THPT Nguyễn Du – Thanh Oai nằm trên QL 21B, cách Hồng Dương 2,2 km về phía bắc | chương 8, mốc thứ hai của nét vẽ chương 10 | OpenStreetMap, nguyenduthanhoai.edu.vn |
| Hồng Dương cách UTT 21 km đường chim bay | chương 10, chương 14 | OpenStreetMap |
| Đường Quang Trung (Hà Đông) bắt đầu từ cầu Trắng | chương 10 | vov.vn; cầu Trắng bắc qua sông Nhuệ là suy từ tên đường Nhuệ Giang, chưa có nguồn nói thẳng |
| Tàu Cát Linh – Hà Đông chạy trên cao dọc Quang Trung – Nguyễn Trãi | chương 10 | hiểu biết chung, chưa dẫn nguồn riêng |

Số liệu ở chương 14 (5 + 4 + 3 + 4 = 16 năm đi học, tốt nghiệp năm 22 tuổi) tính từ `born` và `graduate` trong `app/config.ts`. Tên các môn học, "vé xe buýt tháng", "hè 2022 đi biển" là chi tiết minh hoạ tự đặt, sửa trong file cảnh tương ứng nếu không đúng.

## File nào chứa gì

| File | Nội dung |
|---|---|
| `app/config.ts` | Thông tin buổi lễ và năm sinh. Thẻ năm của từng chương tính từ `born` (đang đoán là 2004). |
| `app/script.ts` | Kịch bản: vị trí 15 ô, thời lượng, kiểu chuyển cảnh, nhịp nhạc, phụ đề, mốc tiếng động, đường máy quay |
| `app/scenes/*.tsx` | Mỗi chương một file, theo đúng mốc giờ trong `script.ts`; `index.tsx` là sổ đăng ký và bảng các chương; `cast.ts` là trang phục nhân vật |
| `app/trans.tsx` | 14 lớp chuyển cảnh |
| `app/paper.tsx` | Bảng màu, con rối và kiểu mặt theo style, bong bóng thoại, mảnh giấy, kéo, con dấu, ghim |
| `app/solid.ts`, `app/scenes/solids.tsx` | Chiếu model 3D ra SVG: máy quay, đặt khối, ba sắc độ, nét viền, bóng đổ; xếp lớp từ xa tới gần |
| `models/phim.sculta`, `scripts/models.mjs` | Kịch bản model 3D và lệnh gói lưới thành `app/models.gen.json` |
| `app/motion.ts` | Khoá hình nảy lò xo chạy liền khung, `twos()` cho cảnh nào muốn giật 12 tư thế mỗi giây, vị trí tay chân |
| `app/sound.ts` | Tiếng động theo chất liệu và 15 bài nhạc nền, mỗi chương một thể loại, khoá vào giờ phim |
| `app/Film.tsx` | Trình chiếu: đồng hồ, máy quay, rung máy, phụ đề, nút điều khiển, vân giấy, lớp chuyển cảnh |

Đổi mốc giờ trong `script.ts` thì sửa luôn mốc tương ứng trong file cảnh.

## Bản cũ

- Bản 9 style (lemo-opuscar): `../_stash/totnghiep-9style-20261215/`.
- Bản sách pop-up 4 cửa: `../_stash/totnghiep-popup-3d/`.

## Gió cuốn mất mũ (`/chill`)

Một hòn đảo chibi 3D trôi trên biển mây, chạy bằng three.js. Phú đang mặc thử áo cử nhân thì gió cuốn mất mũ, con cáo nhặt được đội lên đầu chạy mất. Khách đuổi theo, lướt tới vồ lấy mũ rồi mang về; Phú đội mũ, nhảy một điệu dancesport hài hước, cả nhóm tung mũ dưới pháo hoa rồi tấm thiệp mở ra. Chơi chừng hai phút; nút thiệp (hình phong thư) và "Xem thiệp luôn" mở thiệp bất cứ lúc nào. Không khí lấy cảm hứng từ video "Một Ngày Rong Chơi" của Trịnh Huy Nam.

### Link mời

| Tham số | Ý nghĩa | Ví dụ |
|---|---|---|
| `to` | Tên khách. Nhiều tên cách nhau bằng dấu phẩy (tối đa 7): tên đầu là người chơi, các tên sau là bạn đi cùng. Tên trùng thì thêm số (Lan, Lan 2), ký tự lạ bị bỏ, tên dài cắt ở 18 ký tự | `to=Lan`, `to=Lan,Minh,Tú,Hà` |
| `goi` | Phú gọi khách là gì | `goi=chị`, `goi=bác`, `goi=anh chị` |
| `xung` | Phú tự xưng là gì; bỏ trống thì tự suy từ `goi` (chị → em, bác → cháu, em → anh, mày → tao) | `xung=em` |
| `gio` | giờ mời khách tới (ngày thì cố định); bỏ trống hoặc sai thì lấy `time` trong `app/config.ts` | `gio=9h30`, `gio=9:30`, `gio=14h` |
| `loi` | Kịch bản lời mời 1, 2, 3 của vai khách (bạn, nhóm từ 4 người, anh chị, em, bé, thầy cô, cô chú, ông bà, bố mẹ, mày tao); bỏ trống thì tự chọn theo tên. Cô giáo thì dùng `goi=cô&xung=em`. Sửa câu chữ ở `LETTERS` trong `story.ts` | `loi=2` |
| `nv` | Hình dáng từng người: `nam`, `nu`, `be`, `gia`, `cao`, `meo`, `tho`, `gau` | `nv=tho,gau` |
| `luc` | Vào lúc nào: `ngay`, `chieu`, `dem` | `luc=dem` |

Mỗi tên luôn ra cùng một nhân vật: màu tóc, kiểu tóc, màu áo, kính đều tính từ tên. Trong một nhóm không ai trùng màu áo, không ai trùng cả màu tóc lẫn kiểu tóc. Nhóm từ 4 người có kịch bản riêng: bạn đi cùng cũng nói, gọi tên nhau, vây quanh Phú khi trò chuyện, nhảy cùng lúc ăn mừng.

### Có gì trên đảo

- Điều khiển: WASD hoặc phím mũi tên để đi, Shift chạy, Space nhảy, Q lướt, E trò chuyện và tương tác, F nhìn theo hoạt cảnh vừa báo. Trên điện thoại (`Phone.tsx`) điều khiển kiểu MOBA: cần bên trái (đẩy hết cỡ là chạy), cụm nút tương tác, nhảy, lướt bên phải, kéo chỗ trống để xoay và ngửa lên ngắm trời; thông báo hiện nhỏ ở góc trên trái rồi tự tắt; giờ, bản đồ, thiệp, tiếng, toàn màn hình, tự chơi nằm trong nút cài đặt.
- Nhiệm vụ duy nhất: lấy lại mũ cử nhân. Con cáo đội mũ bỏ chạy khi lại gần; lướt (nghỉ 1,4 giây giữa hai lần) trúng nó lúc đang chạy là vồ được mũ ngay. 12 ánh sao rải quanh đảo (`STARS` trong `map.ts`), không bắt buộc: nhặt liền tay thì thành chuỗi, nốt nhạc leo dần, đủ 12 thì có pháo hoa. Đáy màn hình có dòng mục tiêu, la bàn chỉ về con cáo (hoặc về Phú, hoặc ánh sao gần nhất) và số sao đã nhặt. Vồ cáo, tung mũ có tia lấp lánh và rung nhẹ trên điện thoại.
- Nút **Auto** trên dòng mục tiêu: nhân vật tự đi gặp Phú, để cáo chạy thoát một lần rồi mới bay người vồ lấy mũ, mang mũ về, xem ăn mừng tới khi thiệp mở. Bấm lại, bấm phím đi hay chạm màn hình là chơi tay lại.
- Ngồi ghế đá hay xích đu: Phú tự đi tới ngồi cạnh (xích đu thì cùng đung đưa, kẽo kẹt) và kể một chuyện ngắn; lời ở `BENCH_TALE`, `SWING_TALE` trong `story.ts`. E là đứng dậy, Phú đi về chỗ cũ.
- Đi tàu: lại gần đoàn tàu bấm E để lên ngồi nóc toa cùng Phú (`RIDE_TALE`). Trên tàu: giữ Shift tăng tốc, Space kéo còi, V đổi góc nhìn (sau lưng, ngang hông, trên cao), E xuống tàu; điện thoại có nút riêng.
- Thú nào cũng có tên (bảng tên hiện khi lại gần) và tiếng kêu riêng: chó shiba **Cậu Vàng**, mèo Mỡ, nai, cừu, thỏ, Cáo Lém, Ông Cú Thông Thái; vịt dưới đầm kêu khi đi ngang. Tên ở `PETS` trong `story.ts`. Thú, ghế, đèn, tàu cái nào gần nhất thì nút E chỉ vào cái đó.
- Ban đêm có con sói trên mũi núi ngay trước mặt trăng, chừng 14 giây sau khi trời tối hẳn thì ngẩng đầu hú (rồi cứ 48 giây một lần); bấm F ngắm thì Phú bình luận (`WOLF_QUIP`).
- Bản đồ toàn cảnh: nút bản đồ trên thanh công cụ hoặc phím M (thoát bằng M hay Esc). Máy quay bay lên cao, tự lượn chậm, kéo để xoay, cuộn hay chụm để thu phóng; có ghim tên người chơi, bạn bè, Phú, Cậu Vàng, Cáo Lém, mỏm sói, thác, tàu, đầm sen, ghế, xích đu.
- Mỗi lần chơi bốc ngẫu nhiên một trong vài kịch bản cho lúc gặp Phú, trả mũ, ngồi ghế, xích đu, đi tàu, sói hú (`story.ts`).
- Nhạc nền lo-fi tổng hợp bằng WebAudio (`lofi` trong `app/sound.ts`): piano điện, guitar rải, trống chổi rất nhẹ, tiếng đĩa than; ban đêm bỏ trống. Tắt chung nút loa.
- Cảnh xa (dựng bằng code, hình dáng bốc từ hạt giống cố định): núi đá mọc từ thế giới bên dưới xuyên qua biển mây, sống núi sắc, vách bậc, chóp tuyết, thông trên gờ, thác đổ trong khe. Biển mây là mây thể tích có khe hở; qua khe thấy biển, đồng ruộng, sông, làng (đêm lên đèn).
- Đảo lơ lửng: mép cỏ bo tròn rủ thành múi, đáy là khối đá tảng thuôn tròn, rễ cây và dây leo rủ dưới mép; ba thác từ mép đảo đổ xuống (vị trí ở `SPRINGS` trong `map.ts`). Đảo con quanh đó có cây bông, hoa, suối, một nhà nấm.
- Gió: mở đầu và thỉnh thoảng (chừng 40 giây một lần) có cơn gió với dải gió trắng uốn lượn bay ngang, cỏ hoa cây rạp theo, khăn của Phú bay.
- Tương tác khác: thả đèn trời mang tên khách ở cuối cầu, vuốt ve thú. Đi lên được đường ray quanh đảo; tàu tông trúng thì bị hất văng một vòng, sao quay quanh đầu rồi bật dậy cười (không thua, nghỉ vài giây mới bị tông lại). Câu đùa lúc bị tông nằm ở `BONK` trong `story.ts`.
- Phần kết: Phú nhảy dancesport theo nhịp nhạc (đánh hông, vung tay chéo, xoay vòng, nghiêng người nháy mắt, giữ thế kết), bạn đi cùng đứng gần thì lắc lư cổ vũ. Sau khi đóng thiệp, lúc không trò chuyện Phú vẫn nhảy tiếp. Các thế nhảy nằm ở `STEPS` trong `world.ts`.
- Giọng đọc: khi đang bật tiếng, lời dẫn, lời thoại và kỷ niệm được đọc bằng giọng miền Bắc thu sẵn (`public/chill/voice/*.mp3`), nên điện thoại và máy tính nghe giống nhau. Phú và lời dẫn có một giọng; khách và ba bạn đi cùng mỗi người có giọng nam và giọng nữ, chọn theo hình dáng nhân vật. Câu nào phát mới tải câu đó. Câu mới cắt câu cũ; nút tắt tiếng dừng giọng đọc ngay.
  - Giọng thu sẵn không đọc được tên riêng và giờ hẹn trong link: "Chị Lan ơi" đọc thành "Chị ơi", vài câu khác nói vòng đi (`SPOKEN` trong `story.ts`). Cách xưng hô nằm ngoài danh sách trong `scripts/voice.mjs` thì câu có xưng hô im lặng.
  - Sửa lời thoại hay thêm cách xưng hô thì thu lại: `/var/www/html/muse/vieneu/venv/bin/python scripts/voice.py` (VieNeu-TTS chạy tại máy, chỉ thu câu còn thiếu). `npm test` báo nếu còn câu chưa thu.
- Ba nút ngày, chiều, đêm đổi giờ; trời chuyển dần chứ không nhảy. Ban ngày có chim bay ngang, bướm, khinh khí cầu. Ban đêm có sao, ngân hà, trăng, cực quang, sao băng, mưa sao băng, đom đóm, đèn trời và ông già Noel cưỡi xe tuần lộc (lượt đầu khoảng 9 giây sau khi trời tối hẳn, sau đó mỗi phút một lượt). Tàu hơi nước chạy quanh đảo suốt ngày đêm.

### File

- Vào trang là màn chờ mèo Mỡ ngồi trên mây tung mũ (`Loading.tsx`), dấu chân sáng dần theo phần trăm tải. Lúc này chỉ tải phần thiệp (font, video), xong thì thiệp tự mở; ai không muốn chờ thì bấm "Xem thiệp luôn". Đóng thiệp là tới màn bìa, nền là ảnh chụp đảo (`public/chill/cover-*.webp`, mỗi giờ một ảnh). Bấm "Vào không gian chill" mới tải three.js, model và dựng đảo, màn chờ hiện lại tới khi vẽ xong mấy khung hình đầu.
- Điện thoại xoay ngang là tự bật toàn màn hình (trình duyệt không cho thì chờ cú chạm kế tiếp ngoài thiệp). iPhone không hỗ trợ toàn màn hình cho trang web nên chỉ có màn nhắc xoay máy.
- Thiệp mở ra như một cuốn sớ, giấy dó nhiều lớp kiểu 2.5D, hoa văn góc vẽ tay, có thư cảm ơn theo tên (nhóm đông có lời riêng). Bấm "sẽ tới": giấy màu bung, dấu mộc "Đã xác nhận" đóng xuống, chuông nhỏ, lời cảm ơn; trình duyệt nhớ lại cho lần mở sau.
- Bên trái là lời mời, bên phải là khung ảnh. Thả `public/invite-media.mp4` (hoặc `.webm`, `.jpg`, `.png`, `.webp`) là khung tự dùng file đó (dò lúc khởi động server hoặc lúc build); không có thì là sân khấu giấy cắt 2.5D nhiều lớp trượt theo chuột, Phú nét vẽ tay nhảy (SVG, nút "Đổi điệu"). Trên điện thoại sớ cuộn dọc.
- `app/chill/story.ts`: kịch bản, lời thoại, lời dẫn, link chỉ đường, file lịch. Ba kỷ niệm (lớp trưởng, trượt môn C, bơi tới lớp mùa ngập) lấy từ phụ đề phim ở `/`: một cái hiện khi lấy lại mũ, hai cái Phú kể khi dạo chơi.
- `app/chill/guest.ts`: đọc link, xưng hô, sinh nhân vật.
- Thiệp trên máy tính (rộng từ 1100px) nằm ngang chừng 2:1, ba cột: lời mời, ngày giờ và nút, video. Khối `@media` cuối `chill.module.css`.
- `app/chill/meo.ts` và `Meo.tsx`: link có tên thì mèo Mỡ vác bảng gỗ khắc tên khách ra đập thay chữ "Người giấu tên" trên thiệp, đinh văng, rồi đứng đỡ bảng (bấm vào mèo để chọc). `meo.ts` là kịch bản theo giây (`AT`, lời thoại `SAYS`, tiếng động `CUES`), `Meo.tsx` là hình vẽ SVG. Link không có tên thì giữ chữ "Người giấu tên" (`ANON` trong `guest.ts`), xưng "bạn" - "tôi".
- `app/chill/map.ts`: mặt bằng, độ cao, vật cản (thuần số). Muốn dời cây, đèn, chỗ Phú đứng thì sửa ở đây.
- `app/chill/props.ts`: hình khối dựng bằng code và nhân vật chibi. `sky.ts`: trời, núi, thác, đảo con, ba bảng màu ngày, chiều, đêm. `rock.ts`: texture đá, vật liệu đất đá, khối đảo, dải thác. `clouds.ts`: mây thể tích. `below.ts`: thế giới dưới mây. `life.ts`: tàu, thú, chim, Noel, pháo hoa. `world.ts`: vòng lặp, điều khiển, máy quay, hoạt cảnh. `Chill.tsx`: giao diện và tấm thiệp. `icons.tsx`: bộ icon SVG. `voice.ts`: giọng đọc. `Dancer.tsx`: Phú nhảy trong thiệp.
- `public/chill/*.glb`: model tải về, đã nén còn 1,2 MB; nguồn và giấy phép ở `public/chill/CREDITS.txt` (vài model CC-BY buộc phải ghi công).
- Nút "sẽ tới" trên thiệp: điền link Google Form vào `rsvp` trong `app/config.ts`. Để trống thì nút chỉ đóng dấu và hiện lời cảm ơn trên máy khách, không gửi gì cho Phú.
- Test: `test/story.test.mjs`, `test/chill.test.mjs`, `test/meo.test.mjs`.
