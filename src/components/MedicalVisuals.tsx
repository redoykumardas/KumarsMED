import React, { useState } from 'react';
import {
  Activity,
  Baby,
  Bone,
  Brain,
  Droplet,
  FileHeart,
  Heart,
  Layers,
  Stethoscope,
  Wind,
} from 'lucide-react';
import type { Article, Doctor, TopicIconName, VisualStep } from '../types/portal';

export function TopicIcon({
  name,
  className = 'w-5 h-5',
}: {
  name: TopicIconName;
  className?: string;
}) {
  switch (name) {
    case 'heart':
      return <Heart className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'baby':
      return <Baby className={className} aria-hidden="true" />;
    case 'droplet':
      return <Droplet className={className} aria-hidden="true" />;
    case 'wind':
      return <Wind className={className} aria-hidden="true" />;
    case 'brain':
      return <Brain className={className} aria-hidden="true" />;
    case 'activity':
      return <Activity className={className} aria-hidden="true" />;
    case 'bone':
      return <Bone className={className} aria-hidden="true" />;
  }
}

export function AnatomicalSvgDiagram({
  variant,
}: {
  variant: NonNullable<Article['diagramSvgVariant']>;
}) {
  if (variant === 'ear') {
    return (
      <svg
        viewBox="0 0 800 600"
        className="w-full h-full bg-[#ECFDF5]"
        role="img"
        aria-label="Anatomical diagram of the outer, middle, and inner ear with eustachian tube"
      >
        <defs>
          <linearGradient id="earSkin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F3E7D8" />
            <stop offset="100%" stopColor="#E6D2BC" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill="#ECFDF5" />
        {/* Temporal Bone Mass */}
        <path
          d="M340 120 C480 95, 650 150, 690 290 C710 385, 655 510, 520 510 L355 510 C340 420, 355 340, 360 290 C365 235, 340 185, 340 120 Z"
          fill="#EFE7DA"
          stroke="#C8B9A6"
          strokeWidth="2.5"
        />
        {/* Outer Pinna Curve */}
        <path
          d="M120 150 C60 195, 55 375, 130 430 C175 462, 210 420, 195 365 C180 315, 140 295, 145 245 C150 205, 195 190, 215 220"
          fill="url(#earSkin)"
          stroke="#9E7E63"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Outer Ear Canal */}
        <path
          d="M165 258 L358 262 L358 318 L165 316 Z"
          fill="#E9D6C3"
          stroke="#8D6E56"
          strokeWidth="2.5"
        />
        {/* Tympanic Membrane (Eardrum) */}
        <ellipse
          cx="362"
          cy="290"
          rx="12"
          ry="34"
          fill="#D99B8C"
          stroke="#8C3B2B"
          strokeWidth="2.5"
        />
        {/* Middle Ear Cavity */}
        <path
          d="M372 232 C430 200, 515 215, 525 278 C532 326, 495 360, 445 368 L374 335 Z"
          fill="#F9EFEA"
          stroke="#A65E4E"
          strokeWidth="2.5"
        />
        {/* Fluid Level in Middle Ear */}
        <path
          d="M374 300 Q445 292 520 302 C516 334, 488 358, 445 366 L374 335 Z"
          fill="#E5B97E"
          fillOpacity="0.45"
        />
        {/* Ossicles (Malleus, Incus, Stapes) */}
        <path
          d="M366 286 L402 256 L432 276 L472 272"
          fill="none"
          stroke="#57534E"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Cochlea Spiral */}
        <path
          d="M555 268 C588 228, 650 245, 650 292 C650 335, 600 355, 570 326 C548 305, 565 272, 595 276 C616 279, 622 302, 604 312"
          fill="none"
          stroke="#064E3B"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Semicircular Canals */}
        <path
          d="M532 248 C505 188, 572 162, 588 220"
          fill="none"
          stroke="#064E3B"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Pediatric Eustachian Tube (Short, nearly horizontal angle) */}
        <path
          d="M442 365 L595 456 L576 485 L418 378 Z"
          fill="#F5DFC6"
          stroke="#9E7E63"
          strokeWidth="2.5"
        />
        <path
          d="M455 385 L568 455"
          stroke="#C27D38"
          strokeWidth="3"
          strokeDasharray="6 6"
        />
      </svg>
    );
  }

  if (variant === 'migraine') {
    return (
      <svg
        viewBox="0 0 800 600"
        className="w-full h-full bg-[#ECFDF5]"
        role="img"
        aria-label="Anatomical diagram of cortical visual aura wave and trigeminal nerve branches"
      >
        <rect width="800" height="600" fill="#ECFDF5" />
        {/* Head Silhouette */}
        <path
          d="M230 495 C235 430, 210 385, 190 355 C172 325, 198 292, 200 250 C205 145, 310 75, 455 80 C605 85, 675 185, 665 305 C655 410, 580 465, 515 485 L490 540 L270 540 Z"
          fill="#EFEAE1"
          stroke="#B8ADA0"
          strokeWidth="2.5"
        />
        {/* Cerebral Cortex */}
        <path
          d="M240 245 C240 148, 345 102, 465 108 C578 114, 635 190, 622 285 C612 356, 548 398, 468 388 C425 382, 392 405, 368 430 L345 470 L300 470 L305 380 C260 355, 240 302, 240 245 Z"
          fill="#FAF7F2"
          stroke="#78716C"
          strokeWidth="2.5"
        />
        {/* Cortical Folds */}
        <path
          d="M295 190 Q355 155 415 188 T530 185 M278 260 Q352 232 425 268 T555 255 M315 322 Q392 300 460 335"
          fill="none"
          stroke="#C7BEB3"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Occipital Spreading Aura Wave */}
        <circle cx="578" cy="272" r="56" fill="#D97706" fillOpacity="0.16" />
        <circle cx="578" cy="272" r="36" fill="#D97706" fillOpacity="0.22" stroke="#B45309" strokeWidth="2" strokeDasharray="5 4" />
        {/* Meningeal Vessels */}
        <path
          d="M365 130 C385 168, 412 182, 435 225 M395 142 C432 152, 472 142, 505 168"
          fill="none"
          stroke="#B91C1C"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Trigeminal Nerve Branches */}
        <circle cx="315" cy="312" r="10" fill="#064E3B" />
        <path
          d="M315 312 Q272 250 232 215 M315 312 Q255 305 210 318 M315 312 Q280 375 246 410 M315 312 L372 392"
          fill="none"
          stroke="#064E3B"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (variant === 'gut') {
    return (
      <svg
        viewBox="0 0 800 600"
        className="w-full h-full bg-[#ECFDF5]"
        role="img"
        aria-label="Anatomical diagram of the esophagus, lower esophageal sphincter, and stomach"
      >
        <rect width="800" height="600" fill="#ECFDF5" />
        {/* Diaphragm Line */}
        <path
          d="M150 295 Q400 248 650 295"
          fill="none"
          stroke="#A8A29E"
          strokeWidth="12"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
        {/* Esophagus */}
        <path
          d="M366 80 L366 285 C366 300 414 300 414 285 L414 80 Z"
          fill="#F0D8CF"
          stroke="#8C4F43"
          strokeWidth="2.5"
        />
        {/* Stomach Body */}
        <path
          d="M366 285 C345 315, 318 370, 345 445 C375 518, 520 532, 578 465 C625 410, 610 308, 540 278 C495 258, 438 272, 414 285 Z"
          fill="#F5E1D8"
          stroke="#8C4F43"
          strokeWidth="2.5"
        />
        {/* Acid Pool */}
        <path
          d="M348 395 Q470 378 588 415 C578 488, 480 520, 395 490 C362 478, 346 435, 348 395 Z"
          fill="#D97706"
          fillOpacity="0.24"
        />
        {/* Sphincter Valve Rings */}
        <ellipse cx="390" cy="286" rx="30" ry="11" fill="#064E3B" fillOpacity="0.22" stroke="#064E3B" strokeWidth="2.5" />
      </svg>
    );
  }

  // joint (knee osteoarthritis)
  return (
    <svg
      viewBox="0 0 800 600"
      className="w-full h-full bg-[#ECFDF5]"
      role="img"
      aria-label="Anatomical diagram of knee joint cartilage, meniscus, and synovial capsule"
    >
      <rect width="800" height="600" fill="#ECFDF5" />
      {/* Synovial Joint Capsule Outline */}
      <ellipse
        cx="400"
        cy="308"
        rx="185"
        ry="140"
        fill="#E6F4F1"
        fillOpacity="0.55"
        stroke="#064E3B"
        strokeWidth="2"
        strokeDasharray="6 6"
      />
      {/* Femur (Upper Bone) */}
      <path
        d="M320 70 L328 215 C305 245, 310 285, 355 292 C382 296, 392 282, 400 282 C408 282, 418 296, 445 292 C490 285, 495 245, 472 215 L480 70 Z"
        fill="#EFE6D8"
        stroke="#78716C"
        strokeWidth="2.5"
      />
      {/* Articular Cartilage Cap */}
      <path
        d="M326 270 C342 295, 385 295, 400 284 C415 295, 458 295, 474 270"
        fill="none"
        stroke="#0284C7"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {/* Meniscus Cushions */}
      <path d="M312 315 L376 322 L316 336 Z" fill="#064E3B" fillOpacity="0.35" stroke="#064E3B" strokeWidth="2" />
      <path d="M488 315 L424 322 L484 336 Z" fill="#064E3B" fillOpacity="0.35" stroke="#064E3B" strokeWidth="2" />
      {/* Tibia (Lower Bone) */}
      <path
        d="M315 342 C345 335, 455 335, 485 342 L462 530 L338 530 Z"
        fill="#EFE6D8"
        stroke="#78716C"
        strokeWidth="2.5"
      />
    </svg>
  );
}

export function ArticleThumbnail({
  article,
  className = 'w-full h-full',
}: {
  article: Article;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (article.diagramSvgVariant) {
    return (
      <div className={`${className} overflow-hidden bg-[#ECFDF5]`}>
        <AnatomicalSvgDiagram variant={article.diagramSvgVariant} />
      </div>
    );
  }

  if (article.diagramImageUrl && !imgError) {
    return (
      <img
        src={article.diagramImageUrl}
        alt={article.diagramCaption || article.title}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className} object-contain bg-[#ECFDF5]`}
      />
    );
  }

  return (
    <div
      className={`${className} flex flex-col items-center justify-center bg-[#F3EFE6] text-stone-600 p-4 text-center`}
      role="img"
      aria-label={`${article.topicName} visual guide placeholder`}
    >
      <FileHeart className="w-7 h-7 text-[#064E3B] mb-2" aria-hidden="true" />
      <span className="text-xs font-medium tracking-wide uppercase text-stone-500">
        {article.topicName}
      </span>
      <span className="mt-0.5 text-sm font-editorial text-stone-800 line-clamp-2">
        {article.subTopicName}
      </span>
    </div>
  );
}

export function DoctorAvatar({
  doctor,
  sizeClass = 'w-20 h-20',
}: {
  doctor: Doctor;
  sizeClass?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (doctor.portraitUrl && !imgError) {
    return (
      <img
        src={doctor.portraitUrl}
        alt={`${doctor.name}, ${doctor.specialty}`}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover border border-stone-200 shrink-0 bg-stone-100`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full flex flex-col items-center justify-center font-editorial font-semibold text-white border border-stone-200 shrink-0 select-none`}
      style={{ backgroundColor: doctor.accentTone }}
      aria-label={`${doctor.name} medical profile icon`}
    >
      <Stethoscope className="w-5 h-5 opacity-90 mb-0.5" aria-hidden="true" />
      <span className="text-xs tracking-tight">{doctor.initials}</span>
    </div>
  );
}

export function StepVisualIllustration({
  type,
}: {
  type: VisualStep['visualType'];
}) {
  return (
    <div className="w-full h-full min-h-[110px] rounded-lg bg-[#ECFDF5] border border-stone-200/80 flex items-center justify-center p-3">
      <svg viewBox="0 0 120 84" className="w-24 h-16" aria-hidden="true">
        {type === 'monitor' && (
          <>
            <rect x="18" y="14" width="84" height="56" rx="8" fill="#FFFFFF" stroke="#064E3B" strokeWidth="2" />
            <path d="M28 46 L44 46 L52 28 L62 56 L70 38 L78 46 L92 46" fill="none" stroke="#9A3412" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {type === 'pressure' && (
          <>
            <path d="M18 42 C38 22, 82 22, 102 42" fill="none" stroke="#9A3412" strokeWidth="3" strokeLinecap="round" />
            <path d="M18 54 C38 38, 82 38, 102 54" fill="none" stroke="#064E3B" strokeWidth="3" strokeLinecap="round" />
            <circle cx="60" cy="42" r="5" fill="#9A3412" />
          </>
        )}
        {type === 'lifestyle' && (
          <>
            <circle cx="60" cy="42" r="24" fill="#FFFFFF" stroke="#064E3B" strokeWidth="2" />
            <path d="M60 26 L60 42 L72 48" fill="none" stroke="#064E3B" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M22 42 L30 42 M90 42 L98 42" stroke="#D6CEBE" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {type === 'barrier' && (
          <>
            <rect x="20" y="22" width="80" height="14" rx="4" fill="#E6D2BC" stroke="#9E7E63" strokeWidth="1.5" />
            <rect x="20" y="40" width="80" height="14" rx="4" fill="#F3E7D8" stroke="#9E7E63" strokeWidth="1.5" />
            <path d="M35 16 Q60 6 85 16" fill="none" stroke="#064E3B" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {type === 'care' && (
          <>
            <rect x="34" y="16" width="52" height="52" rx="10" fill="#FFFFFF" stroke="#064E3B" strokeWidth="2" />
            <path d="M60 30 L60 54 M48 42 L72 42" stroke="#064E3B" strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}
        {type === 'trigger' && (
          <>
            <circle cx="60" cy="42" r="22" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
            <path d="M60 28 L60 44" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
            <circle cx="60" cy="52" r="2.5" fill="#B45309" />
          </>
        )}
        {type === 'airway' && (
          <>
            <path d="M60 14 L60 36 L40 60 M60 36 L80 60" fill="none" stroke="#0369A1" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="40" cy="64" r="6" fill="#E0F2FE" stroke="#0369A1" strokeWidth="2" />
            <circle cx="80" cy="64" r="6" fill="#E0F2FE" stroke="#0369A1" strokeWidth="2" />
          </>
        )}
        {type === 'glucose' && (
          <>
            <polygon points="44,24 58,32 58,48 44,56 30,48 30,32" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
            <path d="M64 40 L84 40 M78 34 L84 40 L78 46" fill="none" stroke="#064E3B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
      </svg>
    </div>
  );
}
