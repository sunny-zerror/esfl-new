import React from "react";
import JobVacancies from "./JobVacancies";

const TALENT_POOL_URL = "https://esfl.officenet.in/Current_Job_Vacancy/TalentPoolAddCandidate.aspx";

export default function WorkWithUs() {
  return (
    <section className="bg-(--red) relative py-12 md:py-24 text-white">
      <div className="pattern_bg"></div>

      <div className="container relative z-10 md:mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] gap-10 xl:gap-16 items-start">
          {/* Left Column: WORK WITH US */}
          <div className="flex flex-col">
            <h2
              data-para-effect
              className="uppercase text-white mb-4"
            >
              WORK WITH US
            </h2>

            {/* Body Copy */}
            <div className="space-y-4 text-white/90 text-sm sm:text-base  mt-2">
              <p>
                Work and life in general, is about discovering oneself, realising one&apos;s true potential. At ESFL we are like a large family of dedicated and diverse people. The participative work culture at ESFL encourages employees to think like intrapreneurs and strive towards self-actualisation.
              </p>
              <p>
                We are one of India&apos;s most loved spices and condiments company and are on the way to becoming India&apos;s largest spices and condiments company! Come join us. Be a part of the ESFL family and play your role in adding spice to the everyday lives of people – scripting your own success story in the process.
              </p>
            </div>

            {/* Talent pool link */}
            <p className="mt-8 border-t border-white/20 pt-8 text-white text-base sm:text-lg">
              To register in applicant database for future opportunities{" "}
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={TALENT_POOL_URL}
                className="text-[#F5C451] hover:text-white underline  cursor-pointer transition-colors"
              >
                click here
              </a>
            </p>
          </div>

          {/* Right Column: CURRENT JOB VACANCIES */}
          <JobVacancies />
        </div>
      </div>
    </section>
  );
}
