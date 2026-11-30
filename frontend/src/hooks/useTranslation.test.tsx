import { act, renderHook, waitFor } from '@testing-library/react';
import { useCallback, useEffect, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { useTranslation } from './useTranslation';

describe('translation-driven data loading', () => {
  it('does not restart loading after a response updates component state', async () => {
    let requests = 0;
    const { result, rerender } = renderHook(() => {
      const { t, setLang } = useTranslation();
      const [rows, setRows] = useState<string[]>([]);
      const mapRows = useCallback(() => [t('settings')], [t]);
      useEffect(() => {
        requests++;
        if (requests < 5) setRows(mapRows());
      }, [mapRows]);
      return { rows, setLang, t };
    });
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    expect(requests).toBe(1);
    const original = result.current.t;
    rerender();
    expect(result.current.t).toBe(original);
    expect(requests).toBe(1);
    act(() => result.current.setLang('fr'));
    await waitFor(() => expect(requests).toBe(2));
    act(() => result.current.setLang('en'));
  });
});
