import { Alert, Platform } from 'react-native';

/**
 * Asks before an action that loses or ends something. A native alert on the phone; the browser's
 * confirm dialog in the web build, where React Native's Alert does nothing.
 */
export function confirmAction(opts: { title: string; message: string; confirm: string; destructive?: boolean; onConfirm: () => void }) {
  if (Platform.OS === 'web') {
    const ask = (globalThis as { confirm?: (m: string) => boolean }).confirm;
    if (!ask || ask(`${opts.title}\n\n${opts.message}`)) opts.onConfirm();
    return;
  }
  Alert.alert(opts.title, opts.message, [
    { text: 'Cancel', style: 'cancel' },
    { text: opts.confirm, style: opts.destructive ? 'destructive' : 'default', onPress: opts.onConfirm },
  ]);
}
