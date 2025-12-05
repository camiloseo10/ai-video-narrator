
import React from 'react';

const FeatureCard: React.FC<{ icon: string; title: string; description: string }> = ({ icon, title, description }) => (
    <div className="flex items-start space-x-4 p-6">
        <div className="text-3xl">{icon}</div>
        <div>
            <h3 className="text-xl font-semibold">{title}</h3>
            <p className="mt-2 text-gray-600">{description}</p>
        </div>
    </div>
);

const Features: React.FC = () => {
  return (
    <section className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-extrabold">The fastest way to optimize your video tutorials</h2>
            <p className="mt-4 text-lg text-gray-600">
                NarrateAI lets you optimize and customize video narrations with ease.
            </p>
        </div>
        <div className="mt-16 grid md:grid-cols-2 gap-8 items-center">
            <div className="bg-gray-50 rounded-2xl border border-gray-200">
               <FeatureCard 
                    icon="⏱️" 
                    title="Optimize Narration Instantly" 
                    description="Our revolutionary AI tool cleans up your script in seconds. No more tedious manual editing of 'ums' and 'ahs'. Import your transcript and let the AI do the heavy lifting."
                />
                <div className="border-t border-gray-200">
                    <FeatureCard 
                        icon="🎤" 
                        title="Human-like Neural Voices" 
                        description="Switch from your original recording to a selection of premium, human-sounding neural voices to give your tutorial a professional studio quality."
                    />
                </div>
                <div className="border-t border-gray-200">
                    <FeatureCard 
                        icon="✨" 
                        title="No More Manual Editing" 
                        description="Save hours of work. Our AI handles script refinement, letting you focus on creating great content."
                    />
                </div>
            </div>
            <div className="p-8 bg-gray-900 rounded-2xl shadow-2xl">
                <img src="https://picsum.photos/seed/feature/600/400" alt="Feature illustration" className="rounded-lg" />
                <h3 className="text-white text-2xl font-bold mt-6">New in Digital Design</h3>
                <p className="text-gray-400 mt-2">An inspiring event for the community. Don't miss your ticket!</p>
            </div>
        </div>
      </div>
    </section>
  );
};

export default Features;