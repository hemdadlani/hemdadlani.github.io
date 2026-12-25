// Set to false to keep the original course links without hover cards.
export const showCourseCards = true;

// Summaries adapted from the Berkeley Classes listings linked on Education.
export const courseCards: Partial<Record<string, { instructor: string; description: string }>> = {
  'DATA C140': {
    instructor: 'Ani Adhikari',
    description: 'Probability distributions, conditional expectation, and Markov chains form the basis for computational methods in Bayesian inference and prediction.',
  },
  'INTEGBI 38': {
    instructor: 'Juan Liu, Cindy Looy, Rebecca Tarvin, and Hannah Elena Hilden-Reid',
    description: 'Comparative anatomy and the study of primate behavior reveal the evolutionary origins of human traits.',
  },
  'MATH 143': {
    instructor: 'Kendric Schefers',
    description: 'Methods from commutative algebra and symbolic computation are applied to the study of algebraic curves, surfaces, and Grassmannians.',
  },
  // Supplemented by https://math.berkeley.edu/~hutching/teach/h185/review.pdf
  'MATH H185': {
    instructor: 'Michael J. Ragone',
    description: 'The theory of holomorphic functions includes the Cauchy integral formula, power series expansions, and the evaluation of contour integrals by residues.',
  },
  'ECON 101A': {
    instructor: 'Giacomo Lanzani',
    description: 'Models of consumer and producer behavior explain how market structure and asymmetric information affect equilibrium outcomes.',
  },
  'MATH 104': {
    instructor: 'Obrad Kasum',
    description: 'The analysis of sequences and series leads to criteria for interchanging limits, with applications to continuity and Riemann integration.',
  },
  'MATH 113': {
    instructor: 'Christian Gaetz',
    description: 'The theory of groups, rings, and fields provides a framework for studying congruences, polynomial factorization, and field extensions.',
  },
  'STAT 133': {
    instructor: 'Andrew Bray',
    description: 'Statistical computing in R encompasses database management, data visualization, statistical learning, and model validation.',
  },
  'DATA C8': {
    instructor: 'John DeNero',
    description: 'Statistical inference and computational methods are applied to the analysis of real-world datasets.',
  },
  'MATH 52': {
    instructor: 'Alexander Paulin',
    description: 'Integration techniques and infinite series are studied alongside differential equations and their applications to oscillation and damping.',
  },
  'MATH 110': {
    instructor: 'Edward Frenkel',
    description: 'The study of linear transformations on vector spaces includes eigenvectors, inner products, and the Jordan canonical form.',
  },
  'SCANDIN R5B': {
    instructor: 'Joshua Peter Lee',
    description: 'Comparative readings of Scandinavian and foreign accounts of Scandinavia form the basis for analytical writing.',
  },
  'CHEM 1A': {
    instructor: 'Eric William Neuscamman and Alexis Shusterman',
    description: 'The study of atomic structure and chemical bonding extends to the thermodynamics, kinetics, and equilibria of chemical reactions.',
  },
  'HISTORY 124B': {
    instructor: 'Jaime Sanchez',
    description: 'The emergence of the United States as a global power after World War II is examined alongside domestic struggles for political and social equality.',
  },
  'JAPAN 7A': {
    instructor: 'Ry Beville',
    description: 'Myth, poetry, court diaries, and prose fiction trace the development of Japanese literary culture from the seventh to the eighteenth century.',
  },
  'MATH 55': {
    instructor: 'Mark Haiman',
    description: 'Logic and mathematical induction provide a foundation for proofs in combinatorics, graph theory, and elementary number theory.',
  },
};
