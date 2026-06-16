import styled from 'styled-components/native';
import { ASSET_TYPE_TABS, type AssetTabKey } from '../constants/assets';

interface Props {
  value: AssetTabKey;
  onChange: (key: AssetTabKey) => void;
}

/** 전체 / 주식 / 가상화폐 / ETF 탭 (home·portfolio 공용). 주식·ETF 는 비활성. */
export function AssetTypeTabs({ value, onChange }: Props) {
  return (
    <Row>
      {ASSET_TYPE_TABS.map((tab) => {
        const active = tab.key === value && !tab.disabled;
        return (
          <Tab
            key={tab.key}
            onPress={() => !tab.disabled && onChange(tab.key)}
            disabled={tab.disabled}
            $active={active}
          >
            <TabLabel $active={active} $disabled={!!tab.disabled}>
              {tab.label}
            </TabLabel>
            {tab.disabled && <Soon>준비중</Soon>}
          </Tab>
        );
      })}
    </Row>
  );
}

const Row = styled.View`
  flex-direction: row;
  border-bottom-width: 1px;
  border-bottom-color: ${({ theme }) => theme.colors.border};
`;

const Tab = styled.Pressable<{ $active: boolean }>`
  flex-direction: row;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.md}px;
  margin-right: ${({ theme }) => theme.spacing.md}px;
  border-bottom-width: 2px;
  border-bottom-color: ${({ theme, $active }) => ($active ? theme.colors.brand : 'transparent')};
`;

const TabLabel = styled.Text<{ $active: boolean; $disabled: boolean }>`
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme, $active }) => ($active ? theme.weight.bold : theme.weight.medium)};
  color: ${({ theme, $active, $disabled }) =>
    $disabled ? theme.colors.border : $active ? theme.colors.brand : theme.colors.textFaint};
`;

const Soon = styled.Text`
  margin-left: 4px;
  font-size: 9px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.textFaint};
`;
