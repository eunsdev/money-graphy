import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Modal, Pressable, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { Markdown } from './Markdown';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Props {
  visible: boolean;
  rect: Rect | null;
  content: string;
  isLast: boolean;
  onReply: () => void;
  onRegenerate: () => void;
  onClose: () => void;
}

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const MENU_W = 224;
const ROW_H = 50;

/** 인스타그램 스타일 컨텍스트 메뉴 — 블러 배경 + 말풍선 떠오름 + 옆 메뉴(JS, Expo Go). */
export function MessageContextMenu({
  visible,
  rect,
  content,
  isLast,
  onReply,
  onRegenerate,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      anim.setValue(0);
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
    }
  }, [visible, anim]);

  if (!visible || !rect) return null;

  const rows = isLast ? 2 : 1;
  const menuH = rows * ROW_H + 8;
  const previewH = Math.min(rect.height, SCREEN_H * 0.5);
  const previewTop = Math.max(insets.top + 8, rect.y);

  // 아래 공간 있으면 아래, 없으면 위.
  const below = previewTop + previewH + 10;
  const fitsBelow = below + menuH <= SCREEN_H - insets.bottom - 8;
  const menuTop = fitsBelow ? below : Math.max(insets.top + 8, previewTop - menuH - 10);
  const menuLeft = Math.min(Math.max(12, rect.x), SCREEN_W - MENU_W - 12);

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
        <BlurView intensity={28} tint="dark" style={StyleSheet.absoluteFill} />
      </Pressable>

      {/* 떠오른 말풍선 미리보기 */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: previewTop,
          left: rect.x,
          width: rect.width,
          maxHeight: previewH,
          opacity: anim,
          transform: [{ scale }],
        }}
      >
        <Preview>
          <Markdown text={content} />
        </Preview>
      </Animated.View>

      {/* 메뉴 카드 */}
      <Animated.View
        style={{
          position: 'absolute',
          top: menuTop,
          left: menuLeft,
          width: MENU_W,
          opacity: anim,
          transform: [{ scale }],
        }}
      >
        <Menu>
          <Row
            onPress={() => {
              onClose();
              onReply();
            }}
          >
            <RowText>추가 질문하기</RowText>
            <Ionicons name="arrow-undo-outline" size={19} color="#111827" />
          </Row>
          {isLast && (
            <>
              <Divider />
              <Row
                onPress={() => {
                  onClose();
                  onRegenerate();
                }}
              >
                <RowText>재생성</RowText>
                <Ionicons name="refresh-outline" size={19} color="#111827" />
              </Row>
            </>
          )}
        </Menu>
      </Animated.View>
    </Modal>
  );
}

const Preview = styled.View`
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.lg}px;
  border-radius: 18px;
  background-color: ${({ theme }) => theme.colors.bg};
  overflow: hidden;
`;

const Menu = styled.View`
  border-radius: 14px;
  background-color: ${({ theme }) => theme.colors.bg};
  overflow: hidden;
  shadow-color: #000;
  shadow-opacity: 0.18;
  shadow-radius: 16px;
  shadow-offset: 0px 6px;
  elevation: 10;
`;

const Row = styled.Pressable`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  height: ${ROW_H}px;
  padding: 0 ${({ theme }) => theme.spacing.lg}px;
`;

const RowText = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: ${({ theme }) => theme.colors.text};
`;

const Divider = styled.View`
  height: 1px;
  background-color: ${({ theme }) => theme.colors.border};
`;
