
import React, { useState } from 'react';
import { FAQ_ITEMS } from '../constants';
import { ChevronDownIcon } from './icons/ChevronDownIcon';
import { FaqItem } from '../types';

const FaqItemComponent: React.FC<{ item: FaqItem }> = ({ item }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="border-b border-gray-200 py-6">
            <button
                className="w-full flex justify-between items-center text-left"
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className="text-lg font-medium">{item.question}</span>
                <ChevronDownIcon className={`h-6 w-6 transform transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="mt-4 text-gray-600">
                    <p>{item.answer}</p>
                </div>
            )}
        </div>
    );
};

const FAQ: React.FC = () => {
  return (
    <section className="py-20 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-extrabold">Frequently asked</h2>
        </div>
        <div>
            {FAQ_ITEMS.map((item, index) => (
                <FaqItemComponent key={index} item={item} />
            ))}
        </div>
      </div>
    </section>
  );
};

export default FAQ;
