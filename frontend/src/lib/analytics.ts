const MIXPANEL_TOKEN = import.meta.env.VITE_MIXPANEL_TOKEN;
type Mixpanel = typeof import('mixpanel-browser').default;

let mixpanelPromise: Promise<Mixpanel | null> | null = null;

const getMixpanel = () => {
  if (!MIXPANEL_TOKEN) return Promise.resolve(null);

  if (!mixpanelPromise) {
    mixpanelPromise = import('mixpanel-browser')
      .then((module) => {
        const mixpanel = module.default;
        mixpanel.init(MIXPANEL_TOKEN, {
          debug: false,
          track_pageview: true,
          persistence: 'localStorage',
        });
        return mixpanel;
      })
      .catch(() => null);
  }

  return mixpanelPromise;
};

const whenEnabled = (callback: (mixpanel: Mixpanel) => void) => {
  void getMixpanel().then((mixpanel) => {
    if (mixpanel) callback(mixpanel);
  });
};

export const analytics = {
  identify: (userId: string, traits?: Record<string, unknown>) => {
    whenEnabled((mixpanel) => {
      mixpanel.identify(userId);
      if (traits) mixpanel.people.set(traits);
    });
  },

  reset: () => {
    whenEnabled((mixpanel) => mixpanel.reset());
  },

  track: (event: string, properties?: Record<string, unknown>) => {
    whenEnabled((mixpanel) => mixpanel.track(event, properties));
  },

  trackLogin: (_email: string) => {
    whenEnabled((mixpanel) => mixpanel.track('User Login'));
  },

  trackRegister: (_email: string, name: string) => {
    whenEnabled((mixpanel) => {
      mixpanel.track('User Registered', { has_username: Boolean(name) });
    });
  },

  trackTradeView: (tradeId: string, tradeTitle: string) => {
    whenEnabled((mixpanel) => mixpanel.track('Product Order Viewed', { order_id: tradeId, product_order_title: tradeTitle }));
  },

  trackTradeBuy: (tradeId: string, tradeTitle: string, amount: number, lots: number) => {
    whenEnabled((mixpanel) => {
      mixpanel.track('Product Order Bought', { order_id: tradeId, product_order_title: tradeTitle, amount, lots });
      mixpanel.people.increment('car_orders_bought', 1);
      mixpanel.people.increment('total_spent', amount);
    });
  },

  trackTradeFulfill: (tradeId: string) => {
    whenEnabled((mixpanel) => mixpanel.track('Product Task Completed', { order_id: tradeId }));
  },

  trackDepositRequest: (amount: number, method: string) => {
    whenEnabled((mixpanel) => mixpanel.track('Deposit Requested', { amount, method }));
  },

  trackWithdrawRequest: (amount: number, method: string) => {
    whenEnabled((mixpanel) => mixpanel.track('Withdrawal Requested', { amount, method }));
  },

  trackKycSubmit: () => {
    whenEnabled((mixpanel) => mixpanel.track('KYC Submitted'));
  },

  trackVipUpgrade: (fromLevel: number, toLevel: number) => {
    whenEnabled((mixpanel) => {
      mixpanel.track('VIP Upgraded', { from_level: fromLevel, to_level: toLevel });
      mixpanel.people.set({ vip_level: toLevel });
    });
  },

  trackTicketCreate: (subject: string) => {
    whenEnabled((mixpanel) => mixpanel.track('Support Ticket Created', { subject }));
  },

  trackPageView: (page: string) => {
    whenEnabled((mixpanel) => mixpanel.track('Page Viewed', { page }));
  },
};

export default analytics;
