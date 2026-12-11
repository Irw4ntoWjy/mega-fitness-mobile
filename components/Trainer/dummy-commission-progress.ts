import type { CommissionProgressItem } from "@/type/commission";

/**
 * Dev-only sample for the trainer commission progress cards.
 * Flip to false to see the real /commission/progress data while developing.
 * __DEV__ keeps it out of production builds either way.
 */
export const USE_DUMMY_COMMISSION_PROGRESS = __DEV__ && true;

export const DUMMY_COMMISSION_PROGRESS: CommissionProgressItem[] = [
  // Flat: level 2 of 3, 3 of 5 sessions done towards level 3
  {
    commission_code: "COM-26-054",
    commission_type: "Flat",
    product_id: "f82501cc-15e1-4564-a698-bb0dced72654",
    product_name: "Test Kolam - 1",
    product_type_id: "3",
    product_type_name: "Private",
    session_count: 3,
    current_level: 2,
    max_level: 3,
    required_sessions: 5,
    progress_percentage: 25,
  },
  // Percent: already at the top level
  {
    commission_code: "COM-26-055",
    commission_type: "Percent",
    product_id: "a1b2c3d4-0000-0000-0000-000000000001",
    product_name: "Personal Training 10x",
    product_type_id: "3",
    product_type_name: "Private",
    session_count: 24,
    current_level: 3,
    max_level: 3,
    required_sessions: 0,
    progress_percentage: 100,
  },
  // Percent: not started yet (level 0)
  {
    commission_code: "COM-26-056",
    commission_type: "Percent",
    product_id: "a1b2c3d4-0000-0000-0000-000000000002",
    product_name: "Boxing Private",
    product_type_id: "3",
    product_type_name: "Private",
    session_count: 0,
    current_level: 0,
    max_level: 2,
    required_sessions: 4,
    progress_percentage: 0,
  },
  // Class: 3 classes taught, split by level (level comes from member count per class)
  {
    commission_code: "COM-26-053",
    commission_type: "Class",
    product_id: "f82501cc-15e1-4564-a698-bb0dced72654",
    product_name: "Test Kolam - 1",
    product_type_id: "1",
    product_type_name: "Class",
    session_count: 3,
    required_sessions: 0,
    level_counts: [
      { level: 1, class_count: 1 },
      { level: 2, class_count: 2 },
    ],
  },
  // Class: no classes taught yet this month
  {
    commission_code: "COM-26-057",
    commission_type: "Class",
    product_id: "a1b2c3d4-0000-0000-0000-000000000003",
    product_name: "Body Combat",
    product_type_id: "1",
    product_type_name: "Class",
    session_count: 0,
    required_sessions: 0,
    level_counts: [],
  },
];
