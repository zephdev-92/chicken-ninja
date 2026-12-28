import { useEffect, useRef, useState } from 'react';
import Header from './components/Header';
import CashoutFeed from './components/CashoutFeed';
import GameCanvas from './components/GameCanvas';
import DifficultySelector from './components/DifficultySelector';
import { BetControls, ActionButtons } from './components/BetPanel';
import { WOOD, frame, woodText } from './components/woodSkin';
import Drawer from './components/Drawer';
import InfoPanel from './components/InfoPanel';
import ResultBoard from './components/ResultBoard';
import { useChickenGame } from './hooks/useChickenGame';
import { useSound } from './hooks/useSound';
import { useMediaQuery } from './hooks/useMediaQuery';
import { theme } from './theme';
import { useI18n } from './i18n/react/useI18n';

const sceneEdge = {
  position: 'absolute', left: 0, right: 0, zIndex: 2, pointerEvents: 'none',
  background: `url(${WOOD.edge}) left center / auto 100% repeat-x`,
  boxShadow: '0 0 6px rgba(20,8,2,0.5)',
};

export default function App() {
  const {
    walletBalance, balance,
    bet, setBet, betError,
    status, difficulty, lanes, step_, multiplier, lanesRemaining, activeBet,
    lastOutcome, cashoutMultiplier, message, history, cashoutFeed,
    selectedDifficulty, setDifficulty, isIdleLike, actionPending,
    startRound, step, cashOut,
    setClientSeed, depositToBankroll, withdrawFromBankroll,
    difficulties, difficultyKeys, provablyFair, minBet, maxBet,
  } = useChickenGame();

  const { t, translate, fmt } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [roundAnimating, setRoundAnimating] = useState(false);
  const sound      = useSound();
  // Everything but an upright phone (desktop, tablet, phone held sideways) lays the
  // controls out as one slim bar — levels | message | bet — so the road keeps the
  // height, with the play planks laid over the free bottom-left corner of the scene.
  const bar        = useMediaQuery('(min-width: 700px), (orientation: landscape) and (max-height: 520px)');
  // Bar on a small tablet / sideways phone: tighter gaps and lettering.
  const barTight   = useMediaQuery('(max-width: 899px)');
  // Short or narrow viewports (real phones once browser chrome is subtracted, e.g.
  // ~360×560 on Android Firefox): every control shrinks and the cosmetic wins ticker
  // is hidden, so the road always keeps a usable share of the height.
  // Laptops (wide but ~650px tall) keep the full-size controls: only phones and
  // genuinely short windows go compact.
  const compact    = useMediaQuery('(max-width: 899px) and (max-height: 760px), (max-height: 600px), (max-width: 380px)');
  // Desktop / large tablet: room for the framed message inside the bar. Everywhere else
  // it is written on the scene's bottom moulding, where it costs no height.
  const framedMessage = bar && !barTight;
  const portrait   = useMediaQuery('(orientation: portrait)');
  const barHeight  = !bar ? 44 : compact ? 48 : 54; // levels, message and bet row
  const prevStatus = useRef(status);
  // Latest finished round, only when it matches the current end state (history[0] is
  // the round that just busted/cashed out — see socketClient.js addHistory calls).
  const lastResult = history[0] && (
    (status === 'cashed' && history[0].result === 'cashout') || (status === 'busted' && history[0].result === 'busted')
  ) ? history[0] : null;

  // Cashout has no multi-stage animation ahead of it (the bounce starts the same
  // frame the round ends), so it's still safe to trigger straight off the React
  // status transition. Hop/bust are driven by GameCanvas's onSound instead — the
  // bust sequence (hop → suspense → shuriken flight) plays out ~800ms after the
  // server's status:'busted' arrives, so firing off the status change read as
  // badly out of sync with what's on screen.
  useEffect(() => {
    if (status === 'cashed' && prevStatus.current !== 'cashed') sound.cashout();
    prevStatus.current = status;
  }, [status, sound]);

  const handleGameSound = (event) => {
    if (event === 'hop') sound.hop();
    else if (event === 'impact') sound.bust();
    else if (event === 'target-hit') sound.targetHit();
  };

  const statusLine = (
    <>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>
        {translate(betError || message)}
      </span>
      {status === 'active' && (
        <span style={{ color: theme.accentGold, flexShrink: 0 }}>
          · {t('game.remaining', { count: lanesRemaining })}
        </span>
      )}
      {status === 'cashed' && cashoutMultiplier != null && (
        <span style={{ color: theme.accentGold, flexShrink: 0 }}>· {fmt.multiplier(cashoutMultiplier)}</span>
      )}
    </>
  );

  const actionButtons = (
    <ActionButtons
      onScene={bar}
      bet={bet} balance={balance} minBet={minBet}
      status={status} isIdleLike={isIdleLike} actionPending={actionPending}
      step={step_} multiplier={multiplier} activeBet={activeBet}
      roundAnimating={roundAnimating}
      onStart={startRound} onStep={step} onCashOut={cashOut}
    />
  );

  return (
    // Fullscreen responsive: the game fills the whole viewport in both directions —
    // no more capped/centered phone frame. Only the control tray's arrangement changes
    // with the width (see `wide` above); the road canvas just takes whatever is left.
    <div style={{
      position: 'fixed', inset: 0, background: theme.bgDeep,
      // True app root: Drawer renders as a *sibling* of the game frame below, not a
      // child of it, so fontFamily has to live here to reach both — putting it only on
      // the frame div left the Drawer with no font-family anywhere in its ancestry,
      // falling back to the browser's serif default.
      fontFamily: theme.fontBody,
    }}>
      <div
        style={{
          width: '100%', height: '100%',
          display: 'flex', flexDirection: 'column',
          background: theme.bg, color: theme.textPrimary,
          overflow: 'hidden',
        }}
      >
        <Header balance={balance} onMenuClick={() => setDrawerOpen(true)} compact={compact} />
        {!compact && <CashoutFeed feed={cashoutFeed} />}

        {/* The road is the game — it grows to fill whatever space the control tray below
            doesn't need, instead of sitting in a fixed compact band with a dead gap
            beneath it (PixiRenderer is height-agnostic: track stays bottom-anchored). */}
        {/* Size container: ResultBoard sizes itself in cqw/cqh to fit the scene. */}
        <div style={{ flex: '1 1 auto', minHeight: 0, position: 'relative', containerType: 'size' }}>
          <GameCanvas
            status={status} step={step_} lanes={lanes} lastOutcome={lastOutcome}
            difficulty={status === 'active' ? difficulty : selectedDifficulty}
            onBusyChange={setRoundAnimating}
            onSound={handleGameSound}
          />
          {/* Wood moulding framing the scene top and bottom — overlaid (not extra rows)
              so the canvas size and PixiRenderer layout stay untouched. */}
          <div style={{ ...sceneEdge, height: compact ? '12px' : '23px', top: 0 }} />
          {/* Without a framed message in the tray, the bottom moulding carries the status
              (and any bet error). */}
          <div style={{
            ...sceneEdge, height: framedMessage ? '23px' : '26px', bottom: 0,
            ...(!framedMessage && {
              ...woodText, fontWeight: 700, fontSize: 'clamp(10px, 3vw, 14px)', lineHeight: 1,
              display: 'flex', gap: '5px', alignItems: 'center', justifyContent: 'center',
              padding: '0 6px', whiteSpace: 'nowrap',
            }),
          }}>
            {!framedMessage && statusLine}
          </div>
          {/* The chicken always waits at 30% of the width (VIEW_ANCHOR in PixiRenderer), so
              the corner to its left is free: the planks stop short of the tile it stands
              on (half a tile ≈ 11cqh, capped like the scene scale). Upright tablets have
              open sand below the whole track instead, so there they can be wider. */}
          {bar && (
            <div style={{
              position: 'absolute', zIndex: 3, left: compact ? '10px' : '16px', bottom: '34px',
              width: portrait ? '300px' : 'min(30cqw - min(11cqh, max(63px, 5cqw)) - 26px, 420px)',
            }}>
              {actionButtons}
            </div>
          )}
          <ResultBoard
            status={status}
            roundAnimating={roundAnimating}
            result={lastResult}
            bet={bet}
            canReplay={isIdleLike && !roundAnimating && balance >= bet && bet >= minBet}
            onReplay={startRound}
          />
          {/* Discreet but always reachable entry to the mandatory information
              (rules, RTP, responsible gaming, legal notice) — bottom-right of the
              scene, clear of the chicken which always sits on the left side. */}
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            aria-label={t('game.infoButton')}
            title={t('game.infoTitle')}
            style={{
              position: 'absolute', zIndex: 3, right: compact ? '8px' : '12px', bottom: '34px',
              width: compact ? '28px' : '32px', height: compact ? '28px' : '32px', padding: 0, border: 'none',
              borderRadius: '50%', cursor: 'pointer', opacity: 0.85,
              background: `url(${WOOD.checkOff}) center / 100% 100% no-repeat`,
              boxShadow: '0 1px 4px rgba(20,8,2,0.45)',
              fontFamily: theme.fontWood, fontWeight: 800, fontStyle: 'italic',
              fontSize: compact ? '16px' : '18px', lineHeight: 1, color: theme.woodInk,
            }}
          >
            i
          </button>
        </div>

        {/* Sized to its own content, pinned to the bottom. Wood board (BOARD-WOOD,
            nine-sliced so it spans any width) holds levels/message/bet; upright phones
            stack levels and bet, with the play planks underneath, within thumb reach. */}
        <div style={{
          flex: '0 0 auto', minWidth: 0, background: theme.bgDeep, borderTop: `1px solid ${theme.borderSoft}`,
          display: 'grid', alignItems: 'center', justifyContent: 'center',
          padding: !bar ? '6px 6px 8px' : compact ? '5px 10px' : '8px 16px', gap: '6px',
          // Capped so the board doesn't stretch into endless planks on very wide screens.
          gridTemplateColumns: 'minmax(0, 1240px)',
        }}>
          <div style={{
            ...frame(WOOD.board, 42, framedMessage ? '11px' : bar ? '8px' : '10px'),
            backgroundColor: theme.woodDark, backgroundClip: 'padding-box',
            minWidth: 0,
            display: 'grid', gap: framedMessage ? '12px' : bar ? '8px' : '5px', alignItems: 'center',
            gridTemplateColumns: framedMessage ? 'minmax(0, 1fr) minmax(0, 0.85fr) minmax(0, 1.1fr)'
              : bar ? 'minmax(0, 1fr) minmax(0, 1.1fr)' : 'minmax(0, 1fr)',
          }}>
            <DifficultySelector
              difficultyKeys={difficultyKeys}
              difficulties={difficulties}
              selected={selectedDifficulty}
              onSelect={setDifficulty}
              disabled={!isIdleLike}
              height={barHeight}
              fontSize={bar ? 'clamp(11px, 1.4vw, 15px)' : 'clamp(12px, 3.4vw, 14px)'}
            />

            {framedMessage && (
              <div role="status" style={{
                ...frame(WOOD.cartoucheWood, 22, '8px 12px'),
                ...woodText, fontWeight: 700, fontSize: 'clamp(12px, 1.25vw, 15px)', lineHeight: 1.15,
                height: `${barHeight}px`, minWidth: 0, overflow: 'hidden',
                display: 'flex', flexWrap: 'wrap', columnGap: '6px', alignContent: 'center',
                alignItems: 'center', justifyContent: 'center', textAlign: 'center',
              }}>
                {statusLine}
              </div>
            )}

            <BetControls
              bet={bet} setBet={setBet}
              minBet={minBet} maxBet={maxBet} balance={balance}
              isIdleLike={isIdleLike}
              compact={!framedMessage}
              touch={!bar}
              height={barHeight}
            />
          </div>

          {!bar && actionButtons}
        </div>
      </div>

      <Drawer
        open={drawerOpen} onClose={() => setDrawerOpen(false)}
        walletBalance={walletBalance} balance={balance}
        depositToBankroll={depositToBankroll} withdrawFromBankroll={withdrawFromBankroll}
        provablyFair={provablyFair} onSetClientSeed={setClientSeed} status={status}
        history={history} difficulties={difficulties}
        onOpenInfo={() => { setDrawerOpen(false); setInfoOpen(true); }}
      />

      <InfoPanel open={infoOpen} onClose={() => setInfoOpen(false)} minBet={minBet} maxBet={maxBet} />
    </div>
  );
}
