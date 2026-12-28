# Tập Stepi cho người mới

Ứng dụng web tập step tại nhà: 12 buổi trong 4 tuần, xem và tập theo trên điện thoại. Trang tĩnh, không cần cài đặt hay biên dịch.

## Chạy thử

```bash
python -m http.server 8080
```

Mở `http://localhost:8080`.

## Các tệp

| Tệp | Nội dung |
| --- | --- |
| `index.html`, `app.css`, `app.js` | Màn hình và giao diện |
| `data.js` | Động tác, chuỗi 32 nhịp, 12 buổi, phần hướng dẫn trước mỗi động tác |
| `engine.js` | Nhịp, nhạc tự tạo, giọng nhắc |
| `stage.js`, `coach.js` | Bục, tư thế và hai người hướng dẫn 3D |
| `nhan-vat/` | Dữ liệu hai nhân vật |
| `nguoi-that/` | Hình người thật cho Bước cơ bản, không có trong repository; thiếu thì ứng dụng tự ẩn lựa chọn "Người thật" |
| `cong-cu-dung-nhan-vat/` | Script Python dựng nhân vật: `python3 run.py nam` (hoặc nu) rồi `python3 anat.py nhan-vat/nam.js nhan-vat` để vẽ cơ kiểu giải phẫu, `python3 giay.py nhan-vat` (GOC=thư mục giày gốc) để vẽ giày; ngón xòe/chỉ: dựng thêm với `GRIP=xoe` và `GRIP=chi` rồi `python3 cu_dong.py` |
| `three.min.js` | three.js r147 |

## Nguồn và giấy phép

- Hai nhân vật là hư cấu, dựng từ dữ liệu MakeHuman (CC0) qua gói npm `ara3d-data`.
- three.js: giấy phép MIT.
- Bài tập tổng hợp từ kỹ thuật step phổ thông. Đây không phải giáo trình StepHi.

Mức nâng cao (tuần 5, buổi 13 đến 16): bước xoay, chữ L, chùng chân trên bục, bước dọc bục. Lộ trình 12 buổi cho người mới giữ nguyên.
