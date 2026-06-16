import styled from 'styled-components/native';
import HeaderLogo from '../../assets/images/header-logo.svg';

/** 전역 상단 헤더 — "머니 그라피" 워드마크 (SVG, 벡터). */
export function Header() {
  return (
    <Container>
      <HeaderLogo width={120} height={24} />
    </Container>
  );
}

const Container = styled.View`
  padding: ${({ theme }) => theme.spacing.lg}px ${({ theme }) => theme.spacing.xl}px;
  background-color: ${({ theme }) => theme.colors.bg};
`;
