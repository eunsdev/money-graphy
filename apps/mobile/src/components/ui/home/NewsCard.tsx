import { Image } from 'react-native';
import styled from 'styled-components/native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  title: string;
  press: string;
  thumbnailUrl?: string | null;
  onPress?: () => void;
  /** 가로 캐러셀용 고정 폭(미지정 시 전체폭+좌우여백) */
  width?: number;
}

/** 경제 뉴스 카드 (썸네일 + 제목 오버레이). 탭하면 원문 열기. */
export function NewsCard({ title, press, thumbnailUrl, onPress, width }: Props) {
  return (
    <Card onPress={onPress} $width={width}>
      {thumbnailUrl ? (
        <Thumb source={{ uri: thumbnailUrl }} resizeMode="cover" />
      ) : (
        <ThumbPlaceholder>
          <Ionicons name="newspaper-outline" size={40} color="rgba(255,255,255,0.85)" />
        </ThumbPlaceholder>
      )}
      <Overlay>
        <Title numberOfLines={2}>{title}</Title>
        <Press>{press}</Press>
      </Overlay>
    </Card>
  );
}

const Card = styled.Pressable<{ $width?: number }>`
  ${({ $width, theme }) =>
    $width != null
      ? `width: ${$width}px;`
      : `margin: 0 ${theme.spacing.xl}px;`}
  border-radius: ${({ theme }) => theme.radius.md}px;
  overflow: hidden;
  background-color: #1f2937;
  height: 180px;
  justify-content: flex-end;
`;

const Thumb = styled(Image)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
`;

const ThumbPlaceholder = styled.View`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  align-items: center;
  justify-content: center;
  background-color: #374151;
`;

const Overlay = styled.View`
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.lg}px;
  background-color: rgba(0, 0, 0, 0.5);
`;

const Title = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.white};
`;

const Press = styled.Text`
  margin-top: 2px;
  font-size: ${({ theme }) => theme.font.xs}px;
  color: rgba(255, 255, 255, 0.7);
`;
