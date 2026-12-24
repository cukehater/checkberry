import { View, type ViewProps } from 'react-native';
import { cn } from '../lib/utils';
import { useGlassStyle } from './theme';

/** 콘텐츠 위에 떠 있는 유리 알약(헤더 버튼 묶음, 탭 바). 재질은 useGlassStyle */
export function Glass({ className, style, ...props }: ViewProps) {
  const glass = useGlassStyle();
  return <View className={cn('rounded-full', className)} style={[glass, style]} {...props} />;
}
