// Original generated fictional portraits: identity is defined in history, not inferred from pixels.
import pa1 from "@/assets/portrait-a1.jpg";
import pa2 from "@/assets/portrait-a2.jpg";
import pa3 from "@/assets/portrait-a3.jpg";
import pa4 from "@/assets/portrait-a4.jpg";
import pa5 from "@/assets/portrait-a5.jpg";
import pa6 from "@/assets/portrait-a6.jpg";
import pb1 from "@/assets/portrait-b1.jpg";
import pb2 from "@/assets/portrait-b2.jpg";
import pb3 from "@/assets/portrait-b3.jpg";
import pb4 from "@/assets/portrait-b4.jpg";
import pb5 from "@/assets/portrait-b5.jpg";
import pb6 from "@/assets/portrait-b6.jpg";
import pc1 from "@/assets/portrait-c1.jpg";
import pc3 from "@/assets/portrait-c3.jpg";
import pc4 from "@/assets/portrait-c4.jpg";
import pc5 from "@/assets/portrait-c5.jpg";
import pc6 from "@/assets/portrait-c6.jpg";
import pd1 from "@/assets/portrait-d1.jpg";
import pd2 from "@/assets/portrait-d2.jpg";
import pd3 from "@/assets/portrait-d3.jpg";
import pd4 from "@/assets/portrait-d4.jpg";
import pd5 from "@/assets/portrait-d5.jpg";
import pc2 from "@/assets/portrait-c2.jpg";
import pd6 from "@/assets/portrait-d6.jpg";
import pe1 from "@/assets/portrait-e1.jpg";
import lf from "@/assets/patient-foundation.jpg";
import li from "@/assets/patient-intermediate.jpg";
import la from "@/assets/patient-advanced.jpg";
import lc from "@/assets/patient-complex.jpg";
export const inclusivePatientImages:Record<string,string> = {
 "foundation":pa5,
 "intermediate":pa6,
 "advanced":pb1,
 "complex":pb2,
 "first-prescription":pb3,
 "young-adult":pb4,
 "step-two":pb5,
 "ace-renal":pb6,
 "severe-bp":pd5,
 "pregnancy-planning":pd2,
 "frailty":pc3,
 "resistant-ckd":pc4,
 "amlodipine-oedema":pc5,
 "albuminuric-ckd":pd3,
 "supply-shortage":pd4,
 "pregnancy-26":pd1,
 "carehome-dysphagia":pc6,
 "context-black-48":pa1,
 "context-south-asian-48":pa2,
 "context-black-diabetes":pa3,
 "context-age-58":pa4,
 "context-albuminuria":pc1,
 "context-diabetes-liver":pe1,
};

// Lipids pilot (draft): only portraits no hypertension case uses, so no face is shared between
// different fictional patients. The four landscape portraits are earlier generated images that no
// current case uses. Identity is defined by each case history, never inferred from the image.
export const lipidPatientImages: Record<string, string> = {
 "lipids-cholesterol-high": lf,
 "lipids-starting-statin": li,
 "lipids-statin-intolerance": la,
 "lipids-familial-hypercholesterolaemia": pc2,
 "lipids-hiv-interactions": pd6,
 "lipids-ezetimibe-bempedoic": lc,
};
