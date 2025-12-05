
import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-brand-dark text-gray-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 gap-12">
          <div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white">Start a conversation with us</h2>
            <p className="mt-4 text-lg">
              By starting a conversation with us, we can work together to bring your ideas to life and create something truly amazing. Don't hesitate to reach out.
            </p>
            <div className="mt-6">
              <a href="mailto:support@narrateai.io" className="inline-block bg-gray-800 px-4 py-3 rounded-lg hover:bg-gray-700 transition-colors">
                ✉️ support@narrateai.io
              </a>
            </div>
          </div>
          <form className="space-y-4">
            <input type="text" placeholder="Subject" className="w-full bg-gray-800 p-3 rounded-md border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <div className="grid sm:grid-cols-2 gap-4">
              <input type="text" placeholder="Name" className="w-full bg-gray-800 p-3 rounded-md border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input type="email" placeholder="Email" className="w-full bg-gray-800 p-3 rounded-md border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <textarea placeholder="Message" rows={4} className="w-full bg-gray-800 p-3 rounded-md border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            <button type="submit" className="w-full py-3 rounded-md font-semibold text-white bg-gradient-to-r from-blue-500 to-indigo-600 hover:opacity-90 transition-opacity">
              Submit
            </button>
          </form>
        </div>
        <div className="mt-16 border-t border-gray-800 pt-8 flex flex-col sm:flex-row justify-between items-center text-sm">
          <p>&copy; 2024 NarrateAI.io All rights reserved</p>
          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            <span>Featured on <strong>Product Hunt</strong></span>
            <a href="#" className="hover:text-white">Community</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
