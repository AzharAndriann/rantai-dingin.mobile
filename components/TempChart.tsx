import { useWindowDimensions } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import type { TemperatureReading } from '@/lib/types';

export function TempChart({
  points,
  maxTempC,
}: {
  points: TemperatureReading[];
  maxTempC: number;
}) {
  const { width } = useWindowDimensions();
  return (
    <LineChart
      data={points.map((point) => ({ value: point.temp_c }))}
      width={Math.max(180, width - 100)}
      height={190}
      spacing={12}
      initialSpacing={8}
      hideDataPoints={points.length > 1}
      color="#0284c7"
      thickness={2}
      showReferenceLine1
      referenceLine1Position={maxTempC}
      referenceLine1Config={{ color: '#dc2626', dashWidth: 4, dashGap: 4 }}
      yAxisTextStyle={{ color: '#64748b', fontSize: 11 }}
      yAxisLabelSuffix="°"
    />
  );
}
