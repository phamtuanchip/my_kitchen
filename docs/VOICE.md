# Giọng Mây
160 câu tiếng Việt được ghi sẵn bằng [Piper vais1000](https://huggingface.co/rhasspy/piper-voices/tree/320d5f7f7751a17ef6512d5c23863056c6a11c0f/vi/vi_VN/vais1000/medium). Model weights ở kho piper-voices (MIT); [model card](https://huggingface.co/rhasspy/piper-voices/blob/320d5f7f7751a17ef6512d5c23863056c6a11c0f/vi/vi_VN/vais1000/medium/MODEL_CARD) ghi dữ liệu VAIS-1000 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Tệp âm thanh do game soạn văn bản và tổng hợp từ model, có chỉnh âm lượng rồi ghép thành các tệp Ogg; không đóng gói model, thư viện Piper hay các bản ghi của tập dữ liệu. Không dùng API hoặc thu âm người chơi.
 
Sửa câu ở `tools/voice_lines.json`. Mỗi món có 8 câu. Tải model và JSON cấu hình cùng tên; cài Python, NumPy, Piper TTS 1.4 và FFmpeg, rồi chạy `python tools/make_voice.py /path/to/vi.onnx`. Giữ các file trong `assets/voice` để game chạy không mạng. Game xáo trộn riêng theo từng món trong phiên chơi.

## Offline voice credits

Original dialogue rendered locally with Piper 1.4.2 and converted to mono Ogg Vorbis with FFmpeg. No runtime synthesis, cloud service, voice model or microphone. Models from [Piper voices](https://huggingface.co/rhasspy/piper-voices/tree/320d5f7f7751a17ef6512d5c23863056c6a11c0f).

* English uses en_US-libritts_r-medium, speaker index 4. Training data [LibriTTS-R, Koizumi et al.](https://www.openslr.org/141/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). These are synthesized, normalized lines, with no endorsement implied.
* Vietnamese uses [vi_VN-vais1000-medium](https://huggingface.co/rhasspy/piper-voices/blob/320d5f7f7751a17ef6512d5c23863056c6a11c0f/vi/vi_VN/vais1000/medium/MODEL_CARD). Retain source attribution and confirm commercial rights before store submission.

English regeneration with the matching .onnx.json alongside the model: python tools/make_voice_en.py PATH_TO_ONNX tools/voice_lines_en.json assets/voice
