import React from 'react';
import { motion } from 'motion/react';
import { SERVICES } from '../constants';
import * as Icons from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function Services() {
  return (
    <section id="services" className="py-24 px-6 relative overflow-hidden bg-bg-main">
      <div className="max-w-7xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="flex flex-col md:flex-row md:items-end justify-between mb-20 gap-8"
        >
          <div className="space-y-4 max-w-2xl">
            <h2 className="text-5xl md:text-7xl font-black tracking-tighter leading-[0.9]">
              DOMINATING THE <br />
              <span className="text-primary-light">DIGITAL LANDSCAPE</span>
            </h2>
            <p className="text-xl text-text-secondary leading-relaxed">
              We don't just offer services. We build aggressive growth engines that work while you focus on your business.
            </p>
          </div>
          <Link
            to="/services"
            className="btn-primary px-8 py-4 text-sm tracking-widest uppercase"
          >
            VIEW ALL SERVICES
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {SERVICES.map((service, idx) => {
            const Icon = (Icons as any)[service.icon] || Icons.Zap;
            return (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -12 }}
                className={cn(
                  "group p-10 glass-card rounded-[2.5rem] hover:border-primary/60 transition-all duration-500 relative overflow-hidden",
                  service.featured && "border-primary/40"
                )}
              >
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                
                <div className="relative z-10">
                  <div className="mb-8 inline-flex p-5 rounded-2xl bg-white/5 group-hover:bg-primary group-hover:text-white text-primary-light transition-all duration-300 shadow-xl">
                    <Icon className="w-10 h-10" />
                  </div>
                  <h3 className="text-3xl font-black mb-4 tracking-tight group-hover:text-primary-light transition-colors">
                    {service.title}
                  </h3>
                  <p className="text-text-secondary leading-relaxed text-lg group-hover:text-gray-200 transition-colors">
                    {service.description}
                  </p>
                  <Link
                    to="/contact"
                    className="mt-10 inline-flex items-center gap-3 text-sm font-black tracking-widest text-primary-light opacity-80 group-hover:opacity-100 transition-all duration-300"
                  >
                    LEARN MORE <Icons.ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
