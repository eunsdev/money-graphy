import { Fragment } from 'react';
import { router } from 'expo-router';
import styled from 'styled-components/native';

type LinkHandler = (url: string, title: string) => void;
/** 같은 url 은 같은 각주 번호를 갖도록 누적 상태. */
interface CiteState {
  count: number;
  map: Map<string, number>;
}

interface Props {
  text: string;
  /** 각주 탭 동작. 기본: 인앱 기사뷰(/article)로 이동. */
  onLinkPress?: LinkHandler;
}

const defaultLink: LinkHandler = (url, title) =>
  router.push({ pathname: '/article', params: { url, title } });

/** 채팅용 경량 마크다운 (제목 # ## ###, **굵게**, *기울임*, `코드`, [링크](url)→각주 동그라미, - / 1. 목록, > 인용). */
export function Markdown({ text, onLinkPress }: Props) {
  const onLink = onLinkPress ?? defaultLink;
  const cite: CiteState = { count: 0, map: new Map() };
  // 정리: 참조정의([1]: url) 제거 → URL 없는 각주([한국경제]) 제거.
  const cleaned = text
    .replace(/\r/g, '')
    .replace(/^[ \t]*\[[^\]\n]+\]:.*$/gm, '')
    .replace(/ ?\[[^\]\n]{1,40}\](?!\()/g, '');
  // 본문 끝 "출처 목록" 찌꺼기 줄(각주/구두점만 있는 줄) 제거.
  let lines = cleaned.split('\n').filter((ln) => {
    if (ln.trim() === '') return true; // 문단 간격용 빈 줄은 유지
    const noLinks = ln.replace(/\[[^\]]*\]\([^)\s]+\)/g, '');
    return !/^[\s:,\-·•.。]*$/.test(noLinks);
  });
  // 뒤쪽 빈 줄 정리
  while (lines.length && lines[lines.length - 1].trim() === '') lines = lines.slice(0, -1);
  return (
    <Root>
      {lines.map((line, i) => (
        <Fragment key={i}>{renderBlock(line, i, onLink, cite)}</Fragment>
      ))}
    </Root>
  );
}

function renderBlock(line: string, key: number, onLink: LinkHandler, cite: CiteState) {
  const trimmed = line.trim();
  if (trimmed === '') return <Spacer />;

  const h = /^(#{1,3})\s+(.*)$/.exec(trimmed);
  if (h) {
    const level = h[1].length;
    const Comp = level === 1 ? H1 : level === 2 ? H2 : H3;
    return <Comp>{renderInline(h[2], key, onLink, cite)}</Comp>;
  }

  const quote = /^>\s+(.*)$/.exec(trimmed);
  if (quote) {
    return (
      <Quote>
        <QuoteText>{renderInline(quote[1], key, onLink, cite)}</QuoteText>
      </Quote>
    );
  }

  const bullet = /^[-*]\s+(.*)$/.exec(trimmed);
  if (bullet) {
    return (
      <ListRow>
        <Bullet>•</Bullet>
        <ListText>{renderInline(bullet[1], key, onLink, cite)}</ListText>
      </ListRow>
    );
  }

  const num = /^(\d+)\.\s+(.*)$/.exec(trimmed);
  if (num) {
    return (
      <ListRow>
        <NumMark>{num[1]}.</NumMark>
        <ListText>{renderInline(num[2], key, onLink, cite)}</ListText>
      </ListRow>
    );
  }

  return <Paragraph>{renderInline(trimmed, key, onLink, cite)}</Paragraph>;
}

/** 인라인: [링크](url)→각주 동그라미 / **굵게** / `코드` / *기울임* */
function renderInline(text: string, keyPrefix: number, onLink: LinkHandler, cite: CiteState) {
  const out: React.ReactNode[] = [];
  const regex = /(\[[^\]]*\]\([^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) out.push(<Plain key={`${keyPrefix}-${i++}`}>{text.slice(last, m.index)}</Plain>);
    const tok = m[0];
    const k = `${keyPrefix}-${i++}`;
    if (tok.startsWith('[')) {
      const lm = /^\[([^\]]*)\]\(([^)\s]+)\)$/.exec(tok);
      if (lm) {
        const [, label, url] = lm;
        let n = cite.map.get(url);
        if (n == null) {
          n = ++cite.count;
          cite.map.set(url, n);
        }
        out.push(
          <Cite key={k} onPress={() => onLink(url, label || url)}>
            {` ${n}`}
          </Cite>,
        );
      } else {
        out.push(<Plain key={k}>{tok}</Plain>);
      }
    } else if (tok.startsWith('**')) out.push(<Bold key={k}>{tok.slice(2, -2)}</Bold>);
    else if (tok.startsWith('`')) out.push(<Code key={k}>{tok.slice(1, -1)}</Code>);
    else out.push(<Italic key={k}>{tok.slice(1, -1)}</Italic>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(<Plain key={`${keyPrefix}-${i++}`}>{text.slice(last)}</Plain>);
  return out;
}

const Root = styled.View``;

const Paragraph = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 22px;
  color: ${({ theme }) => theme.colors.text};
`;

const H1 = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.lg}px;
  line-height: 26px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme }) => theme.colors.text};
`;

const H2 = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.md}px;
  line-height: 24px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const H3 = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 22px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const ListRow = styled.View`
  flex-direction: row;
  align-items: flex-start;
  gap: 6px;
`;

const Bullet = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 22px;
  color: ${({ theme }) => theme.colors.brand};
`;

const NumMark = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 22px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.brand};
`;

const ListText = styled.Text`
  flex: 1;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 22px;
  color: ${({ theme }) => theme.colors.text};
`;

const Quote = styled.View`
  border-left-width: 3px;
  border-left-color: ${({ theme }) => theme.colors.border};
  padding-left: ${({ theme }) => theme.spacing.md}px;
`;

const QuoteText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 22px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Spacer = styled.View`
  height: 8px;
`;

const Plain = styled.Text``;

const Bold = styled.Text`
  font-weight: ${({ theme }) => theme.weight.bold};
`;

const Italic = styled.Text`
  font-style: italic;
`;

const Code = styled.Text`
  font-family: monospace;
  background-color: ${({ theme }) => theme.colors.bgSoft};
  color: ${({ theme }) => theme.colors.up};
`;

const Cite = styled.Text`
  font-size: 11px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.primary};
`;
