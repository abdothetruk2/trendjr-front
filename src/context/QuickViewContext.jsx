import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import QuickView from '../components/QuickView';

const QuickViewContext = createContext({
  openQuickView: () => {},
  closeQuickView: () => {},
});

export function QuickViewProvider({ children }) {
  const [product, setProduct] = useState(null);

  const openQuickView = useCallback((item) => {
    if (item) setProduct(item);
  }, []);

  const closeQuickView = useCallback(() => {
    setProduct(null);
  }, []);

  const value = useMemo(
    () => ({ openQuickView, closeQuickView }),
    [openQuickView, closeQuickView],
  );

  return (
    <QuickViewContext.Provider value={value}>
      {children}
      <QuickView product={product} open={Boolean(product)} onClose={closeQuickView} />
    </QuickViewContext.Provider>
  );
}

export function useQuickView() {
  return useContext(QuickViewContext);
}
