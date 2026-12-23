# Changelog

버전은 플러그인마다 따로 올린다. `plugins/<이름>/.claude-plugin/plugin.json`의 `version`과 여기 제목을 맞춘다.

## paper2arch 0.2.0 (2026-12-23)
- Windows와 Linux에서도 만들고 점검한다. 브라우저는 Chrome, Edge, Chromium 순서로 찾고, 다른 것은 `PAPER2ME_BROWSER`로 정한다.
- 맑은 고딕과 Noto Sans에서도 글이 상자를 넘지 않게 글자 폭을 맞춘다. macOS의 그림은 그대로다.
- 스크린샷의 한 부분만 보는 `build.py --zoom`.

## paper2ko 0.2.0 (2026-12-23)
- Windows와 Linux에서도 추출하고 번역한다. 두 OS에서는 그래픽카드가 없어도 빠른 `basic`으로 추출한다.
- 처음 실행할 때 없는 프로그램을 OS에 맞는 명령으로 설치한다. Intel Mac, macOS 13 이하, Windows ARM에서는 안 된다고 알린다.

## paper2arch 0.1.0 (2026-12-22)
- 첫 버전. 논문 PDF → 구조도 + 식 카드 HTML, 한국어·영어.
- 이미지 자리에는 그 논문의 실제 이미지를 넣는다. 제목은 `<모델 이름> Architecture`로 통일한다.

## paper2ko 0.1.0 (2026-12-22)
- 첫 버전. 논문 PDF → 전체 한국어 번역 HTML(수식, 그림, 표, 역주, 필기 도구)과 누락 점검.
