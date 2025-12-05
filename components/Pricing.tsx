
import React from 'react';
import { PRICING_PLANS } from '../constants';
import { CheckIcon } from './icons/CheckIcon';
import { PricingPlan } from '../types';


const PlanCard: React.FC<{ plan: PricingPlan }> = ({ plan }) => (
    <div className={`p-8 rounded-2xl ${plan.isFeatured ? 'bg-white text-brand-dark' : 'bg-gray-800/50'}`}>
        <h3 className="text-lg font-semibold">{plan.name}</h3>
        <p className="mt-2">
            <span className="text-4xl font-extrabold">{plan.price}</span>
            <span className="text-gray-400">{plan.priceDetail}</span>
        </p>
        <hr className={`my-6 ${plan.isFeatured ? 'border-gray-200' : 'border-gray-700'}`} />
        <ul className="space-y-4">
            {plan.features.map((feature, index) => (
                <li key={index} className="flex items-center">
                    <CheckIcon className="h-5 w-5 text-green-400 mr-3" />
                    <span>{feature}</span>
                </li>
            ))}
        </ul>
        <button className={`w-full mt-8 py-3 rounded-full font-semibold transition-colors ${
            plan.isFeatured 
            ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:opacity-90' 
            : 'bg-gray-700 hover:bg-gray-600'
        }`}>
            {plan.name === 'Free' ? 'Try now' : 'Buy now'}
        </button>
    </div>
);


const Pricing: React.FC = () => {
  return (
    <section className="py-20 bg-brand-dark text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-extrabold">For your needs</h2>
        </div>
        <div className="mt-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
           {PRICING_PLANS.map((plan, index) => <PlanCard key={index} plan={plan} />)}
        </div>
      </div>
    </section>
  );
};

export default Pricing;
