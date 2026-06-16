import { useEffect, useRef } from 'react';
import { ActivityIndicator, Linking } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useToast } from '../components/Toast/ToastProvider';
import { api } from '../lib/apiClient';
import { formatKrw } from '../lib/format';

/** 뉴스 기사 인앱 WebView. 읽은 시간만큼 크레딧(현금) 적립. */
export default function ArticleScreen() {
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();
  const toast = useToast();
  const qc = useQueryClient();
  const startRef = useRef(Date.now());
  const firedRef = useRef(false);

  // 화면을 떠날 때 체류 시간만큼 적립 요청.
  useEffect(() => {
    startRef.current = Date.now();
    return () => {
      if (firedRef.current) return;
      firedRef.current = true;
      const secs = Math.round((Date.now() - startRef.current) / 1000);
      if (secs < 10) return;
      api
        .earnReading(secs)
        .then((r) => {
          if (r.earnedKrw > 0) {
            toast(`기사 읽기 +${formatKrw(r.earnedKrw)} 적립 💰`, 'success');
            qc.invalidateQueries({ queryKey: ['wallet'] });
            qc.invalidateQueries({ queryKey: ['reward'] });
          }
        })
        .catch(() => undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Safe edges={['top']}>
      <TopBar>
        <IconButton onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#111827" />
        </IconButton>
        <TitleText numberOfLines={1}>{title ?? '기사'}</TitleText>
        <IconButton onPress={() => url && Linking.openURL(url)} hitSlop={12}>
          <Ionicons name="open-outline" size={22} color="#6B7280" />
        </IconButton>
      </TopBar>

      {url ? (
        <WebView
          source={{ uri: url }}
          startInLoadingState
          renderLoading={() => (
            <Loading>
              <ActivityIndicator color="#84CC16" />
            </Loading>
          )}
          style={{ flex: 1 }}
        />
      ) : (
        <Loading>
          <Empty>주소가 없어요.</Empty>
        </Loading>
      )}
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const TopBar = styled.View`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.lg}px;
  border-bottom-width: 1px;
  border-bottom-color: ${({ theme }) => theme.colors.border};
`;

const IconButton = styled.Pressable``;

const TitleText = styled.Text`
  flex: 1;
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Loading = styled.View`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const Empty = styled.Text`
  color: ${({ theme }) => theme.colors.textSub};
`;
