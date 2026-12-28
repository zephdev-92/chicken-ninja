import { theme } from '../theme';
import { WOOD, frame, woodText, inkText } from './woodSkin';
import { useI18n } from '../i18n/react/useI18n';

// Four wood tiles: red plank (LEVEL-ON) for the selected level, raw wood (LEVEL-OFF)
// for the others — the red tile alone marks the selection.
// Columns are minmax(0, …) so the tiles always shrink to the block, never overflow it.
export default function DifficultySelector({ difficultyKeys, difficulties, selected, onSelect, disabled, height, fontSize }) {
  const { t, fmt } = useI18n();
  return (
    <div style={{
      display: 'grid', gap: '5px', minWidth: 0,
      gridTemplateColumns: `repeat(${difficultyKeys.length}, minmax(0, 1fr))`,
    }}>
      {difficultyKeys.map((key) => {
        const d = difficulties[key];
        const active = key === selected;
        const dim = disabled && !active;
        return (
          <button
            key={key}
            onClick={() => onSelect(key)}
            disabled={disabled}
            aria-pressed={active}
            style={{
              ...frame(active ? WOOD.levelOn : WOOD.levelOff, 12, '4px'),
              ...(active ? woodText : inkText),
              minWidth: 0, overflow: 'hidden',
              height: `${height}px`,
              padding: 0,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0,
              fontSize, lineHeight: 1.1,
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: dim ? 0.55 : 1,
              filter: dim ? 'grayscale(0.4)' : 'none',
              transition: 'opacity 150ms ease, transform 120ms ease',
              boxShadow: active ? `0 0 0 2px ${theme.accentGold}` : 'none',
              borderRadius: '6px',
            }}
          >
            <span style={{ whiteSpace: 'nowrap', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t(`difficulty.${key}`)}</span>
            <span style={{ fontSize: '1.15em' }}>{fmt.percentWhole(d.deathChance)}</span>
          </button>
        );
      })}
    </div>
  );
}
