import { Share } from 'react-native';
import { shareApp, STORE_LINK } from '../src/share';

test('sharing sends the store link, and a failure is harmless', async () => {
  const share = jest
    .spyOn(Share, 'share')
    .mockResolvedValueOnce({ action: 'sharedAction', activityType: undefined })
    .mockRejectedValueOnce(new Error('no apps'));
  await shareApp();
  expect(share).toHaveBeenCalledWith({
    message: expect.stringContaining(STORE_LINK),
  });
  await expect(shareApp()).resolves.toBeUndefined();
});
