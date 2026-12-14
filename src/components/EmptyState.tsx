import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Plate } from './Plate';
import { Text } from './Text';

interface Props {
  title: string;
  body: string;
  seed?: string;
  children?: ReactNode;
}

/** An empty plate with a short message. */
export function EmptyState({ title, body, seed = 'empty', children }: Props) {
  return (
    <View style={styles.wrap}>
      <Plate look={[]} seed={seed} size={120} />
      <Text variant="section" style={styles.title}>
        {title}
      </Text>
      <Text variant="lead" style={styles.body}>
        {body}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 12 },
  title: { fontSize: 22, lineHeight: 28, marginTop: 16, marginBottom: 6, textAlign: 'center' },
  body: { textAlign: 'center', marginBottom: 16 },
});
