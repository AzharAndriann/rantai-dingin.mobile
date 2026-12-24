import { useState } from 'react';
import { View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import type { TemperatureReading } from '@/lib/types';

export function TempChart({
  points,
  maxTempC,
}: {
  points: TemperatureReading[];
  maxTempC: number;
}) {
  const [width, setWidth] = useState(0);
  return (
    <View
      className="w-full min-w-0 overflow-hidden"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <LineChart
          data={points.map((point) => ({ value: point.temp_c }))}
          width={Math.max(1, width - 64)}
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
      )}
    </View>
  );
}
