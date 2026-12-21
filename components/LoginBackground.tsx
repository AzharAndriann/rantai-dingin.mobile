import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

export function LoginBackground() {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
    >
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="glow" cx="25%" cy="12%" rx="85%" ry="55%">
            <Stop offset="0" stopColor="#B8E5DD" stopOpacity={0.2} />
            <Stop offset="1" stopColor="#B8E5DD" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#glow)" />
      </Svg>
      <Svg width={280} height={280} style={{ position: 'absolute', top: -85, right: -85 }}>
        <Circle cx={140} cy={140} r={125} fill="none" stroke="white" strokeOpacity={0.08} />
        <Circle cx={140} cy={140} r={80} fill="none" stroke="white" strokeOpacity={0.08} />
      </Svg>
      <Svg width={300} height={300} style={{ position: 'absolute', bottom: -95, left: -105 }}>
        <Circle cx={150} cy={150} r={145} fill="none" stroke="white" strokeOpacity={0.1} />
      </Svg>
      <Svg
        width="100%"
        height={180}
        viewBox="0 0 400 180"
        preserveAspectRatio="none"
        style={{ position: 'absolute', bottom: 0 }}
      >
        <Path d="M0 60 Q100 15 200 60 T400 60" fill="none" stroke="white" strokeOpacity={0.12} />
        <Path d="M0 85 Q100 40 200 85 T400 85 V180 H0Z" fill="white" fillOpacity={0.04} />
        <Path d="M0 115 Q100 70 200 110 T400 110 V180 H0Z" fill="white" fillOpacity={0.05} />
      </Svg>
    </View>
  );
}
