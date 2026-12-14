/**
 * Photos for the user's own recipes. Picked from the phone's gallery (the system photo picker,
 * no camera or storage permission) and copied into the app's own folder so they survive the
 * gallery photo being deleted. Nothing is uploaded.
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

/** Let the user choose a photo. Returns a uri the app can keep, or null if they cancelled. */
export async function pickRecipePhoto(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.7,
  });
  if (res.canceled || !res.assets?.[0]) return null;
  const uri = res.assets[0].uri;
  if (Platform.OS === 'web') return uri; // the web build keeps the picked image as-is
  const dir = new Directory(Paths.document, 'recipe-photos');
  dir.create({ idempotent: true, intermediates: true });
  const ext = (uri.split('?')[0].match(/\.(\w+)$/)?.[1] ?? 'jpg').toLowerCase();
  const dest = new File(dir, `photo-${Date.now()}.${ext}`);
  await new File(uri).copy(dest);
  return dest.uri;
}

/** Remove a stored recipe photo. Safe to call with any uri. */
export function deleteRecipePhoto(uri: string | undefined): void {
  if (!uri || Platform.OS === 'web' || !uri.includes('recipe-photos')) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Already gone.
  }
}
