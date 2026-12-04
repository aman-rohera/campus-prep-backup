import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  FileText,
  BookOpen,
  ArrowRight,
  ChevronRight,
  PlusCircle,
} from 'lucide-react';
import { SearchInput } from '@/components/ui/SearchInput';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { apiClient } from '@/lib/api/client';
import { Company, InterviewExperience, PreparationResource } from '@/types';
import { ProposeCompanyModal } from '@/features/contributions/ProposeCompanyModal';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const [isProposeModalOpen, setIsProposeModalOpen] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [experiences, setExperiences] = useState<InterviewExperience[]>([]);
  const [resources, setResources] = useState<PreparationResource[]>([]);

  useEffect(() => {
    Promise.all([
      apiClient.getCompanies(),
      apiClient.getInterviewExperiences(),
      apiClient.getResources(),
    ]).then(([c, e, r]) => {
      setCompanies(c);
      setExperiences(e);
      setResources(r);
    });
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroSearch.trim()) {
      navigate(`/companies?search=${encodeURIComponent(heroSearch.trim())}`);
    } else {
      navigate('/companies');
    }
  };

  return (
    <div className="pb-16">
      {/* Search-First Hero */}
      <section className="bg-white border-b border-slate-200 py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Dhirubhai Ambani University • Placement Intelligence
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-navy-800 leading-[1.12]">
              Know the Selection Process before you walk into the room.
            </h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
              Explore historical Campus Drives at DAU, ordered Selection Rounds, compensation details, and pseudonymous Interview Experiences from seniors and alumni.
            </p>
          </div>

          <form onSubmit={handleHeroSearch} className="max-w-2xl">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1">
                <SearchInput
                  value={heroSearch}
                  onChange={setHeroSearch}
                  placeholder="Search companies (e.g., Sprinklr, Morgan Stanley, Oracle)..."
                  className="w-full"
                />
              </div>
              <Button type="submit" variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Search Companies
              </Button>
            </div>
          </form>

          {companies.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
              <span className="font-medium text-slate-700">Quick access:</span>
              {companies.slice(0, 5).map((comp) => (
                <Link
                  key={comp.id}
                  to={`/companies/${comp.slug}`}
                  className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-slate-700 hover:text-brand-700 hover:border-brand-300 transition-colors"
                >
                  {comp.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Intelligence Grid: Companies List + Recent Experiences */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Recruiting Companies Index (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-brand-600" />
                <h2 className="text-lg font-bold text-navy-800 tracking-tight">
                  Recruiting Companies
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsProposeModalOpen(true)}
                  className="text-xs font-medium text-slate-600 hover:text-brand-700"
                >
                  + Propose Company
                </button>
                <Link
                  to="/companies"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {companies.slice(0, 5).map((company) => (
                <Link
                  key={company.id}
                  to={`/companies/${company.slug}`}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50/80 transition-colors group"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-slate-900 group-hover:text-brand-700 truncate">
                        {company.name}
                      </span>
                      <span className="text-xs text-slate-500 truncate">{company.industry}</span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-1">{company.overview}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right hidden sm:block">
                      <div className="text-xs font-semibold text-slate-900 tabular-nums">
                        {company.totalHistoricalDrives} {company.totalHistoricalDrives === 1 ? 'Drive' : 'Drives'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {company.averageInterviewDifficulty}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600" />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Right: Recent Interview Experiences (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-600" />
                <h2 className="text-lg font-bold text-navy-800 tracking-tight">
                  Recent Interview Experiences
                </h2>
              </div>
              <Link
                to="/experiences"
                className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
              >
                Browse all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {experiences.slice(0, 3).map((exp) => (
                <Link
                  key={exp.id}
                  to={`/companies/${exp.companySlug}`}
                  className="block bg-white border border-slate-200 rounded-lg p-4 hover:border-brand-300 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {exp.companyName}
                    </span>
                    <Badge
                      variant={
                        exp.candidateOutcome === 'OFFERED'
                          ? 'success'
                          : exp.candidateOutcome === 'REJECTED'
                          ? 'danger'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {exp.candidateOutcome}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {exp.preparationTips}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>{exp.author.stablePseudonym}</span>
                    <span className="tabular-nums">
                      Cycle {exp.recruitmentYear} • {exp.roundDetails.length} rounds
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Preparation Resources Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-brand-600" />
            <h2 className="text-lg font-bold text-navy-800 tracking-tight">
              Preparation Resources
            </h2>
          </div>
          <Link
            to="/resources"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
          >
            All resources <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {resources.slice(0, 3).map((res) => (
            <a
              key={res.id}
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white border border-slate-200 rounded-lg p-4 hover:border-brand-300 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="neutral" size="sm">
                    {res.topic}
                  </Badge>
                  <span className="text-[11px] text-slate-400">{res.author.stablePseudonym}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 pt-1">{res.title}</h3>
                <p className="text-xs text-slate-600 line-clamp-2">{res.description}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Contribution Callout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-navy-800">
              Completed a DAU Campus Drive recently?
            </h3>
            <p className="text-xs text-slate-600 max-w-2xl">
              Share your Selection Round experience under a Stable Pseudonym. CampusPrep is a student-driven placement intelligence archive—not an ATS or job application portal.
            </p>
          </div>
          <Link to="/contribute" className="shrink-0">
            <Button variant="primary" size="sm" leftIcon={<PlusCircle className="w-4 h-4" />}>
              Share Experience
            </Button>
          </Link>
        </div>
      </section>

      <ProposeCompanyModal
        isOpen={isProposeModalOpen}
        onClose={() => setIsProposeModalOpen(false)}
      />
    </div>
  );
};
