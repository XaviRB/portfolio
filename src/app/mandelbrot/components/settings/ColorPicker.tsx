import { HexColorPicker, HexColorInput } from 'react-colorful';
import type { RgbColor } from 'react-colorful';
import styles from '../../mandelbrot.module.scss';

// react-colorful works in hex strings internally — these helpers convert
const rgbToHex = ({ r, g, b }: RgbColor): string =>
  '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

const hexToRgb = (hex: string): RgbColor => {
  const n = parseInt(hex.replace('#', ''), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

interface ColorPickerProps {
  label: string;
  value: RgbColor;
  onChange: (color: RgbColor) => void;
}

export default function ColorPicker({ label, value, onChange }: ColorPickerProps) {
  const hex = rgbToHex(value);
  const handleChange = (h: string) => onChange(hexToRgb(h));

  return (
    <div className={styles.colourPicker}>
      <span className={styles.label}>{label}</span>
      <HexColorPicker color={hex} onChange={handleChange} style={{ width: '100%' }} />
      <div className={styles.hexRow}>
        <span className={styles.description}>Hex</span>
        <HexColorInput
          color={hex}
          onChange={handleChange}
          prefixed
          aria-label={`${label} hex value`}
          className={styles.hexInput}
        />
      </div>
    </div>
  );
}
