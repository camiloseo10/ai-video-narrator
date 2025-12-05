
export enum AppState {
    LANDING,
    EDITING,
}

export type PricingPlan = {
  name: string;
  price: string;
  priceDetail: string;
  features: string[];
  isFeatured: boolean;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type NeuralVoice = {
    id: string;
    name: string;
    lang: string;
};

export type ResolutionOption = {
  id: string;
  name: string;
  platform: string;
  width: number;
  height: number;
};
