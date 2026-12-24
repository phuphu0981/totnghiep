// Sửa thông tin buổi lễ và các mốc năm ở đây.
export const EVENT = {
  name: "Phú",
  major: "Công nghệ thông tin",
  school: "Trường Đại học Công nghệ Giao thông vận tải (UTT)",
  time: "10:30",
  date: "Thứ Bảy, 26/12/2026",
  place: "Hội trường lớn UTT",
  rsvp: "", // link Google Form (hoặc Zalo, Messenger) cho nút "Mình sẽ tới" của /chill; để trống thì nút chỉ hiện lời cảm ơn, không gửi gì
  campus: "54 Triều Khúc, P. Thanh Liệt, Hà Nội",
  // Năm sinh: các thẻ năm của từng ô truyện tính từ đây (vào lớp 1 lúc 6 tuổi, vào UTT lúc 18 tuổi).
  born: 2004,
  graduate: 2026,
};

// Tên khách lấy từ ?to=Lan, cắt gọn để khỏi tràn thiệp.
export const guest = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 30) : "");
