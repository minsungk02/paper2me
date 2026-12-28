# paper2ppt

논문 PDF 하나를 **발표용 PowerPoint 초안**으로 만드는 Claude Code 스킬입니다. 덱은 한국어로 나옵니다.

[![DETR 논문으로 만든 덱](skills/paper2ppt/examples/DETR/slides.png)](skills/paper2ppt/examples/DETR/slides.png)

<sub>예시 논문: [DETR](https://arxiv.org/abs/2005.12872) (Carion et al., 2020, CC0). 이 덱을 만든 원본은 [examples/DETR](skills/paper2ppt/examples/DETR)에 있습니다. 출처는 [NOTICE](NOTICE)를 보세요.</sub>

- **주장 하나로 이어집니다.** 그리기 전에 논문의 주장을 한 문장으로 정하고, 앞 장이 남긴 질문에 다음 장이 답하도록 순서를 짭니다. 주장에 필요 없는 내용은 Appendix로 보냅니다.
- **PowerPoint에서 바로 고칩니다.** 구조도는 도형, 수식은 PowerPoint 수식, 그래프는 PowerPoint 차트입니다. 이미지로 남는 것은 사진과 논문의 결과 그림뿐입니다.
- **발표할 수 있게 나옵니다.** 클릭할 때마다 글과 그림이 같이 나오고, 발표자 노트에 할 말과 누를 곳, 조심할 말, 예상 질문의 답, 논문 쪽 번호가 적혀 있습니다.
- **실험 결과는 그래프로 보여 줍니다.** 발표에 필요한 숫자만 골라 막대와 선으로 그리고, 원래의 표는 Appendix에 옮깁니다.
- 다 만든 뒤 글 넘침, 겹침, 작은 글자, 클릭 수를 자동으로 점검하고, 덱을 만들지 않은 AI가 논문과 한 번 더 대조합니다.

## 준비물

미리 있어야 하는 것은 [Claude Code](https://claude.com/claude-code)와 [Git](https://git-scm.com/downloads)뿐입니다. 나머지는 처음 실행할 때 Claude가 확인하고, 없는 것만 물어본 뒤 대신 설치합니다.

<table>
  <tr><th width="280">프로그램</th><th width="400">쓰는 곳</th><th width="320">없으면</th></tr>
  <tr><td>uv</td><td>Python과 필요한 패키지 준비</td><td>쓸 수 없음</td></tr>
  <tr><td>poppler</td><td>PDF 읽기, 그림 자르기</td><td>쓸 수 없음</td></tr>
  <tr><td>LibreOffice (수백 MB)</td><td>만든 화면을 Claude가 눈으로 확인</td><td>확인하지 못한 초안이 나옴</td></tr>
  <tr><td>Chrome이나 Edge</td><td>Keynote 같은 다른 프로그램에서 보일 수식 그림</td><td>PowerPoint에서는 그대로 보임. 식이 그림 자리보다 넓은지는 점검하지 못함</td></tr>
</table>

PowerPoint는 만들 때는 없어도 되고, 발표하거나 고칠 때 씁니다.

## 설치

Claude Code 안에서 두 줄을 차례로 입력합니다.

```
/plugin marketplace add minsungk02/paper2me
```
```
/plugin install paper2ppt@paper2me
```

## 사용

<table>
  <tr><th width="450">입력</th><th width="550">결과</th></tr>
  <tr><td><code>/paper2ppt ./my-paper</code></td><td>15분 발표용 덱</td></tr>
  <tr><td><code>/paper2ppt ./my-paper 10</code></td><td>10분 발표용 덱</td></tr>
  <tr><td><code>/paper2ppt ./my-paper 20 구성안 먼저</code></td><td>구성안을 보여 주고, 확인을 받은 뒤 제작</td></tr>
</table>

`./my-paper`는 PDF 하나가 든 폴더입니다. 덱은 그 폴더의 `slides/<논문 약칭>.pptx`로 생깁니다. 같은 폴더에 [paper2arch](../paper2arch/README.ko.md)의 구조도나 [paper2ko](../paper2ko/README.md)의 번역본이 있으면 블록 이름, 텐서 shape, 사진, 용어를 가져다 씁니다. 없어도 됩니다.

### 고치기

"6쪽 그림에서 encoder를 더 크게", "실험 장을 하나 줄여 줘"처럼 말하면 됩니다. PowerPoint에서 직접 고친 뒤라면 저장하고 말하세요. **직접 고친 곳은 그대로 두고 말한 곳만 바꿔** `_v2` 파일로 새로 만듭니다.
"앞으로는 글을 더 짧게"처럼 다음 논문에도 적용할 말은 `~/.paper2me/ppt-style.md`에 모아 두고 다음부터 따릅니다. 이 파일은 스킬을 업데이트해도 남습니다.

## 알아 둘 점

- **초안입니다.** 발표 전에 PowerPoint에서 한 번 넘겨 보며 수식과 클릭 순서를 확인하고, 중요한 숫자는 논문과 함께 보세요.
- 설명하려고 만든 숫자에는 캡션에 `(숫자는 예시)`라고 적혀 있습니다.
- 글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)가 설치되어 있으면 그것을, 없으면 맑은 고딕을 씁니다. 발표할 컴퓨터에 같은 글꼴이 없으면 줄바꿈이 달라질 수 있습니다.
- 양식은 하나입니다. 바탕과 제목 모양은 PowerPoint의 슬라이드 마스터에서 한 번에 바꿀 수 있습니다. 그림, 캡션, 그래프의 색과 글의 위치는 장마다 따로 정해져 있어 따라 바뀌지 않으니, 그 장에서 고치거나 Claude에게 말하세요.
- 발표자 이름과 날짜는 비워 둡니다. 표지와 Q & A 장, 두 곳에서 채우세요.
- Mac에서는 화면을 확인하려고 LibreOffice를 임시 폴더에 복제해 씁니다. PowerPoint가 있으면 그 안의 맑은 고딕을 복제본에 넣습니다. 원래 프로그램은 바뀌지 않습니다.
- 덱에는 논문의 그림과 사진이 들어 있습니다. 발표할 때 출처를 밝히고, 파일을 인터넷에 올릴 때는 [논문의 라이선스](../../README.md#라이선스)를 먼저 확인하세요.
