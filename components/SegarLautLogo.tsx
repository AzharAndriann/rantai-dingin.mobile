import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export function SegarLautLogo({ size = 72 }: { size?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: '#000000',
        shadowOpacity: 0.2,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
      }}
    >
      <Svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none">
        <Path
          d="M3 9C5.5 6.5 8 6.5 10.5 9C13 11.5 15.5 11.5 18 9C19.5 7.5 20.5 7.2 21.5 7.8M3 15C5.5 12.5 8 12.5 10.5 15C13 17.5 15.5 17.5 18 15C19.5 13.5 20.5 13.2 21.5 13.8"
          stroke="#1E5C4B"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
