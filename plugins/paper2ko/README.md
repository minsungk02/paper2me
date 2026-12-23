# paper2ko

영어 논문 PDF 전체를 한국어로 번역해, 원문 그림과 수식이 그대로 든 **HTML과 PDF**로 만드는 Claude Code 스킬입니다. 요약이 아니라 모든 문장을 옮깁니다. 번역 결과는 한국어만 지원합니다.

- 수식은 깨끗하게 다시 그리고, 표는 글자로 옮기고, 그림은 원문 이미지를 그대로 싣습니다.
- 번역이 끝나면 원문과 **절 · 식 번호 · 그림 · 표 · 인용 번호 · 숫자**를 세어 빠진 곳을 찾습니다.
- 원문의 오류나 앞뒤가 안 맞는 곳은 고치지 않고 **역주**로 알려 줍니다.
- **공부하던 방식대로 필기**합니다. HTML은 브라우저에서 바로 펜 · 형광펜 · 메모를 쓰고, PDF는 Zotero나 Goodnotes에 넣어 씁니다.

## 준비물

미리 있어야 하는 것은 [Claude Code](https://claude.com/claude-code)와 [Git](https://git-scm.com/downloads)뿐입니다. 나머지는 처음 실행할 때 Claude가 확인하고, 없는 것만 물어본 뒤 대신 설치합니다. 관리자 암호가 필요한 것은 입력할 명령을 알려 줍니다(Mac에 [Homebrew](https://brew.sh)가 없을 때 등).

<table>
  <tr><th width="280">프로그램</th><th width="400">쓰는 곳</th><th width="320">없으면</th></tr>
  <tr><td>Python 3.9 이상</td><td>HTML 만들기, 누락 점검</td><td>쓸 수 없음</td></tr>
  <tr><td><a href="https://github.com/opendatalab/MinerU">MinerU</a> 4.1.3</td><td>PDF에서 본문 · 수식 · 그림 꺼내기</td><td>쓸 수 없음</td></tr>
  <tr><td>poppler</td><td>PDF 쪽을 그림으로 읽기</td><td>쓸 수 없음</td></tr>
  <tr><td>Chrome이나 Edge</td><td>수식 점검, PDF 만들기</td><td>HTML만 만들어짐</td></tr>
</table>

**용량이 큰 것은 MinerU 하나입니다.** 프로그램과 모델을 합쳐 Mac은 3GB 남짓, Windows와 Linux는 1.5GB쯤 자리를 차지합니다. 추출은 내 컴퓨터에서 돌고(MinerU에 원격 서버를 따로 설정했다면 그 서버를 씁니다), 번역할 때는 Claude가 논문 내용을 읽습니다.

<table>
  <tr><th width="450">컴퓨터</th><th width="550">되나요</th></tr>
  <tr><td>Mac (M1 이후, macOS 14 이상)</td><td>됩니다. 메모리 16GB 이상을 권합니다</td></tr>
  <tr><td>Windows 10 · 11 (Intel · AMD), Linux</td><td>됩니다. 그래픽카드가 없어도 됩니다</td></tr>
  <tr><td>Intel Mac, macOS 13 이하, Windows ARM (Snapdragon)</td><td><b>안 됩니다.</b> MinerU가 지원하지 않습니다</td></tr>
</table>

어디까지 시험했는지는 [첫 화면](../../README.md#설치)에 있습니다. 결과 HTML은 수식을 그릴 때, PDF는 만들 때 인터넷(수식과 글꼴 CDN)을 씁니다.

## 설치

Claude Code 안에서 두 줄을 차례로 입력합니다.

```
/plugin marketplace add minsungk02/paper2me
```
```
/plugin install paper2ko@paper2me
```

새 버전을 받는 방법은 [첫 화면의 업데이트](../../README.md#업데이트)에 있습니다.

## 사용

<table>
  <tr><th width="450">입력</th><th width="550">결과</th></tr>
  <tr><td><code>/paper2ko ./my-paper</code></td><td>논문 전체 번역</td></tr>
  <tr><td><code>/paper2ko ./my-paper 3.1-3.4</code></td><td>3.1절부터 3.4절까지만</td></tr>
  <tr><td><code>/paper2ko ./my-paper PDF로만 뽑아 줘</code></td><td>이미 번역한 논문을 PDF로. 다시 번역하지 않음</td></tr>
</table>

`./my-paper`는 PDF 하나가 든 폴더입니다. **논문마다 폴더를 따로** 만드세요. 중간에 멈췄으면 같은 명령을 다시 입력해 이어서 번역합니다.

<table>
  <tr><th width="300">파일</th><th width="700">내용</th></tr>
  <tr><td><code>translation.html</code></td><td>컴퓨터에서 바로 읽고 필기하는 번역본. 그림이 안에 들어 있어 이 파일만 옮겨도 됩니다</td></tr>
  <tr><td><code>translation_&lt;논문&gt;.pdf</code></td><td>Zotero, Goodnotes, 태블릿에 넣는 번역본. A4 크기이고 목차와 글자 선택이 됩니다</td></tr>
  <tr><td><code>translation.md</code></td><td>번역 원본. 고치고 싶으면 Claude에게 "이 부분 바꿔 줘"라고 하면 됩니다</td></tr>
  <tr><td><code>extracted/</code></td><td>PDF에서 꺼낸 본문과 그림</td></tr>
</table>

## 알아 둘 점

- 논문 형식이 드물면(절 제목이 없는 글, `Extended Data Fig. 1` 같은 캡션) 빠진 곳을 다 찾지 못할 수 있습니다.
- `(Kim et al., 2024)`처럼 저자와 연도로 쓰는 인용은 빠져도 오류로 잡지 않고, 연도 숫자가 모자라다는 확인 항목으로만 알려 줍니다.
- PDF에서 꺼낸 그림은 가장자리가 조금 잘릴 수 있습니다. 눈에 띄면 "그림 1이 잘렸어, PDF에서 다시 잘라 줘"라고 하세요.
- 자동 점검은 **빠진 것**을 찾고, 뜻을 제대로 옮겼는지는 번역하지 않은 AI가 원문과 한 번 더 대조합니다. 그래도 놓칠 수 있으니 중요한 문장은 원문과 함께 보세요.
- 참고문헌 목록은 싣지 않습니다. 본문의 인용 번호는 그대로 남습니다.
- 필기는 브라우저에 저장됩니다. 도구 막대의 "HTML 저장"을 누르면 필기가 든 파일로 남길 수 있습니다. 번역을 고치거나 점검하면 `translation.html`이 새로 만들어지고, 필기가 저장된 파일은 `translation (필기).html`로 남습니다.
- HTML의 글자 위에 한 필기는 운영체제가 다른 컴퓨터에서 열거나 인쇄하면 위치가 어긋날 수 있습니다. 여러 기기에서 볼 거라면 PDF에 필기하세요.
- PDF에는 브라우저에서 한 필기가 들어가지 않습니다. 번역을 고치면 PDF도 새로 만들어지니, Zotero나 Goodnotes에는 새 파일을 다시 넣어야 합니다.
- 번역본에는 논문의 본문과 그림이 통째로 들어 있습니다. 혼자 읽는 용도로 쓰고, 남에게 보내거나 올리려면 [논문의 라이선스](../../README.md#라이선스)를 먼저 확인하세요.
