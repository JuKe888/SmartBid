export const updateNotificationToggle = async ({
  userId,
  category,
  subSettingId,
  enabled,
}: {
  userId: string;
  category: string;
  subSettingId: string;
  enabled: boolean;
}) => {
  try {
    const res = await fetch('https://5c7uyciyzf.execute-api.us-west-2.amazonaws.com/prod/updateNotificationSettingsToggle', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        category,
        subSettingId,
        enabled,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update setting');
    return data;
  } catch (err) {
    console.error('Toggle update error:', err);
    throw err;
  }
};