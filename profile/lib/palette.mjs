/**
 * Theme palettes for light and dark GitHub README cards.
 * Uses the exact shades specified for light/dark cards and squares,
 * plus 7 portrait shades derived from the accent.
 */

const ACCENT_PRESETS = {
  red: {
    light: {
      card: '#FBF3EC',
      cardAlt: '#F6EAE1',
      border: '#EAD3CC',
      text: '#1E0B0C',
      secondary: '#7A5E5A',
      squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
      // 7 shades ordered from lightest (1) to darkest (7) for light-card portrait
      portrait: [
        '#F9D8D2',
        '#F6B8AE',
        '#F18E83',
        '#E75B55',
        '#E1141A',
        '#A60C12',
        '#5E0509',
      ],
      accent: '#E1141A',
      accentSoft: '#F7C6BF',
      tagBg: '#F3E3DC',
      success: '#1A7F37',
    },
    dark: {
      card: '#140A0B',
      cardAlt: '#1B0E10',
      border: '#2E1A1C',
      text: '#FBF3EC',
      secondary: '#A98F8B',
      squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
      // 7 shades ordered from darkest (1) to brightest (7) so flipped mapping pops on dark card
      portrait: [
        '#38070A',
        '#5A0D12',
        '#851016',
        '#B8131A',
        '#E1141A',
        '#FF5A5E',
        '#FF999C',
      ],
      accent: '#FF5A5E',
      accentSoft: '#5A0D12',
      tagBg: '#241214',
      success: '#3FB950',
    },
  },
  blue: {
    light: {
      card: '#F2F6FC',
      cardAlt: '#E8EFFA',
      border: '#CEDCF0',
      text: '#0C1628',
      secondary: '#526582',
      squares: ['#E2EAF5', '#B9D2F4', '#75A9EE', '#2563EB', '#163D99'],
      portrait: ['#D6E5FA', '#B4CEF6', '#84B2F0', '#4F8CE8', '#2563EB', '#1A47B0', '#0F2A6B'],
      accent: '#2563EB',
      accentSoft: '#B9D2F4',
      tagBg: '#E4ECF7',
      success: '#1A7F37',
    },
    dark: {
      card: '#0A0F1A',
      cardAlt: '#101828',
      border: '#1E2D45',
      text: '#F2F6FC',
      secondary: '#8CA0BE',
      squares: ['#141E30', '#1B3766', '#2252A3', '#3B82F6', '#7CB3FF'],
      portrait: ['#17284A', '#1E3A70', '#2452A3', '#2F6CE0', '#4F90FA', '#7BB2FF', '#B3D3FF'],
      accent: '#60A5FA',
      accentSoft: '#1B3766',
      tagBg: '#162133',
      success: '#3FB950',
    },
  },
  green: {
    light: {
      card: '#F2F9F4',
      cardAlt: '#E7F3EA',
      border: '#CAE3D0',
      text: '#0B1E12',
      secondary: '#4F6E59',
      squares: ['#E1EFE5', '#B5E2C2', '#6BC889', '#16A34A', '#0E662E'],
      portrait: ['#D3EEDD', '#AFE0BF', '#7ACD96', '#44B86E', '#16A34A', '#117435', '#09441F'],
      accent: '#16A34A',
      accentSoft: '#B5E2C2',
      tagBg: '#E2F0E6',
      success: '#1A7F37',
    },
    dark: {
      card: '#09140D',
      cardAlt: '#0F1F15',
      border: '#1B3324',
      text: '#F2F9F4',
      secondary: '#87A892',
      squares: ['#122419', '#164528', '#1C6E3B', '#22C55E', '#6EE79A'],
      portrait: ['#13301D', '#174A29', '#1D6B39', '#22964C', '#2EC466', '#6EE79A', '#AEF4C7'],
      accent: '#4ADE80',
      accentSoft: '#164528',
      tagBg: '#14261B',
      success: '#3FB950',
    },
  },
};

export function getPalette(accentName = 'red', mode = 'light') {
  const key = String(accentName || 'red').toLowerCase();
  const preset = ACCENT_PRESETS[key] || ACCENT_PRESETS.red;
  return preset[mode === 'dark' ? 'dark' : 'light'];
}
