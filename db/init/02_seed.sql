USE eval_db;

SET NAMES utf8mb4;

INSERT INTO departments (id, code, name_th) VALUES
(1,'IT','แผนกวิชาเทคโนโลยีสารสนเทศ'),(2,'ME','แผนกวิชาเครื่องกล'),(3,'EL','แผนกวิชาอิเล็กทรอนิกส์'),
(4,'ACC','แผนกวิชาการบัญชี'),(5,'MKT','แผนกวิชาการตลาด');

INSERT INTO users (id, email, password_hash, name_th, role, department_id) VALUES
(1,'admin@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ผู้ดูแลระบบ','admin',1),
(2,'eva.it@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','กรรมการประเมินไอที','evaluator',1),
(3,'t.it01@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูไอที 01','evaluatee',1),
(4,'eva.me@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','กรรมการประเมินเครื่องกล','evaluator',2),
(5,'t.me01@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูเครื่องกล 01','evaluatee',2),
(6,'t.acc01@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูบัญชี 01','evaluatee',4),
(7,'t.it02@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูไอที 02','evaluatee',1),
(8,'t.me02@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูเครื่องกล 02','evaluatee',2),
(9,'t.el02@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูอิเล็กทรอนิกส์ 02','evaluatee',3),
(10,'t.acc02@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูบัญชี 02','evaluatee',4),
(11,'t.mkt02@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูการตลาด 02','evaluatee',5),
(12,'t.it03@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูไอที 03','evaluatee',1),
(13,'t.me03@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูเครื่องกล 03','evaluatee',2),
(14,'t.el03@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูอิเล็กทรอนิกส์ 03','evaluatee',3),
(15,'t.acc03@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูบัญชี 03','evaluatee',4),
(16,'t.mkt03@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูการตลาด 03','evaluatee',5),
(17,'t.it04@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูไอที 04','evaluatee',1),
(18,'t.me04@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูเครื่องกล 04','evaluatee',2),
(19,'t.el04@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูอิเล็กทรอนิกส์ 04','evaluatee',3),
(20,'t.acc04@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูบัญชี 04','evaluatee',4),
(21,'t.mkt04@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูการตลาด 04','evaluatee',5),
(22,'t.it05@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูไอที 05','evaluatee',1),
(23,'t.me05@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูเครื่องกล 05','evaluatee',2),
(24,'t.el05@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูอิเล็กทรอนิกส์ 05','evaluatee',3),
(25,'t.acc05@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูบัญชี 05','evaluatee',4),
(26,'t.mkt05@ccollege.ac.th','$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i','ครูการตลาด 05','evaluatee',5);

INSERT INTO evaluation_periods (id, code, name_th, buddhist_year, start_date, end_date, status) VALUES
(1,'Y2568','การประเมินครูประจำปี 2568',2568,'2025-10-01','2026-09-30','active'),
(2,'Y2567','การประเมินครูประจำปี 2567',2567,'2024-10-01','2025-09-30','closed');

INSERT INTO evaluation_topics (id, code, title_th, description, weight) VALUES
(1,'A5-1','การจัดการเรียนการสอน','คุณภาพการวางแผนการสอน สื่อ การวัดผล และผลสัมฤทธิ์ของผู้เรียน',15),
(2,'A5-2','การบริหารจัดการชั้นเรียน','บรรยากาศ กฎระเบียบ การดูแล/ให้คำปรึกษา และกิจกรรมส่งเสริม',21),
(3,'A5-3','การพัฒนาตนเองและพัฒนาวิชาชีพ','การอบรม/สัมมนา งานวิจัย แผนพัฒนาตนเอง',15),
(4,'A5-4','ด้านอื่นๆ (PA/ผลงาน/จรรยาบรรณ)','ผลงานตามหน้าที่ จรรยาบรรณ และแบบประเมิน PA',9);

INSERT INTO indicators (id, topic_id, code, name_th, type, weight) VALUES
(1,1,'T1-PLAN','แผนการจัดการเรียนรู้','score_1_4',1.00),
(2,1,'T1-MEDIA','สื่อการเรียนรู้','score_1_4',1.00),
(3,1,'T1-ASSESS','หลักฐานการวัดและประเมินผล','score_1_4',1.00),
(4,1,'T1-REFLECT','บันทึกหลังการสอน','yes_no',1.00),
(5,1,'T1-STUWORK','ผลงานนักเรียน','score_1_4',1.00),
(6,2,'T2-CHART','แผนภูมิ/ตาราง','yes_no',1.00),
(7,2,'T2-HOMEVISIT','บันทึกการเยี่ยมบ้าน','yes_no',1.00),
(8,2,'T2-COUNSEL','บันทึกการให้คำปรึกษา','yes_no',1.00),
(9,2,'T2-ACT','โครงการ/กิจกรรม','score_1_4',1.00),
(10,3,'T3-CERT','เกียรติบัตร/วุฒิบัตร','yes_no',1.00),
(11,3,'T3-RESEARCH','เอกสาร/งานวิจัย','score_1_4',1.00),
(12,3,'T3-IDP','แผนพัฒนาตนเอง','yes_no',1.00),
(13,3,'T3-SELFASSESS','ผลการประเมินตนเอง','yes_no',1.00),
(14,3,'T3-SCHOOLPART','มีส่วนร่วมกิจกรรมโรงเรียน','score_1_4',1.00),
(15,4,'T4-PA','แบบประเมิน PA','yes_no',1.00),
(16,4,'T4-WORK','ผลงานที่เกิดจากหน้าที่','score_1_4',1.00),
(17,4,'T4-ETHICS','จรรยาบรรณวิชาชีพ','score_1_4',1.00);

INSERT INTO evidence_types (id, code, name_th) VALUES
(1,'E-PLAN','หลักฐาน: แผนการจัดการเรียนรู้'),
(2,'E-MEDIA','หลักฐาน: สื่อการเรียนรู้'),
(3,'E-ASSESS','หลักฐาน: หลักฐานการวัดและประเมินผล'),
(4,'E-REFLECT','หลักฐาน: บันทึกหลังการสอน'),
(5,'E-STUWORK','หลักฐาน: ผลงานนักเรียน'),
(6,'E-CHART','หลักฐาน: แผนภูมิ/ตาราง'),
(7,'E-HOMEVISIT','หลักฐาน: บันทึกการเยี่ยมบ้าน'),
(8,'E-COUNSEL','หลักฐาน: บันทึกการให้คำปรึกษา'),
(9,'E-ACT','หลักฐาน: โครงการ/กิจกรรม'),
(10,'E-CERT','หลักฐาน: เกียรติบัตร/วุฒิบัตร'),
(11,'E-RESEARCH','หลักฐาน: เอกสาร/งานวิจัย'),
(12,'E-IDP','หลักฐาน: แผนพัฒนาตนเอง'),
(13,'E-SELF','หลักฐาน: ผลการประเมินตนเอง'),
(14,'E-PART','หลักฐาน: มีส่วนร่วมกิจกรรมโรงเรียน'),
(15,'E-PA','หลักฐาน: แบบประเมิน PA'),
(16,'E-WORK','หลักฐาน: ผลงานที่เกิดจากหน้าที่'),
(17,'E-ETHICS','หลักฐาน: จรรยาบรรณวิชาชีพ');

INSERT INTO indicator_evidence (indicator_id, evidence_type_id) VALUES
(1,1),(2,2),(3,3),(4,4),(5,5),(6,6),(7,7),(8,8),(9,9),(10,10),(11,11),(12,12),(13,13),(14,14),(15,15),(16,16),(17,17);

INSERT INTO assignments (id, period_id, evaluator_id, evaluatee_id, dept_id) VALUES
(10,1,2,3,1),
(11,1,4,5,2),
(12,1,2,6,4),
(13,1,2,7,1),
(14,1,4,8,2),
(15,1,4,9,3),
(16,1,2,10,4),
(17,1,2,11,5),
(18,1,2,12,1),
(19,1,4,13,2),
(20,1,4,14,3),
(21,1,2,15,4),
(22,1,2,16,5),
(23,1,2,17,1),
(24,1,4,18,2),
(25,1,4,19,3),
(26,1,2,20,4),
(27,1,2,21,5),
(28,1,2,22,1),
(29,1,4,23,2),
(30,1,4,24,3),
(31,1,2,25,4),
(32,1,2,26,5);

INSERT INTO evaluation_results (id, assignment_id, period_id, evaluator_id, evaluatee_id, indicator_id, score, value_yes_no, status, submitted_at) VALUES
(101,10,1,2,3,4,NULL,1,'draft',NULL),
(102,10,1,2,3,1,3,NULL,'submitted',NOW()),
(103,10,1,2,3,2,4,NULL,'submitted',NOW()),
(104,11,1,4,5,1,4,NULL,'submitted',NOW()),
(105,11,1,4,5,2,3,NULL,'submitted',NOW()),
(106,11,1,4,5,3,3,NULL,'submitted',NOW()),
(107,11,1,4,5,4,NULL,1,'submitted',NOW()),
(108,11,1,4,5,5,2,NULL,'submitted',NOW()),
(109,11,1,4,5,6,NULL,1,'submitted',NOW()),
(110,11,1,4,5,7,NULL,1,'submitted',NOW()),
(111,11,1,4,5,8,NULL,0,'submitted',NOW()),
(112,11,1,4,5,9,3,NULL,'submitted',NOW()),
(113,11,1,4,5,10,NULL,1,'submitted',NOW()),
(114,11,1,4,5,11,4,NULL,'submitted',NOW()),
(115,11,1,4,5,12,NULL,1,'submitted',NOW()),
(116,11,1,4,5,13,NULL,1,'submitted',NOW()),
(117,11,1,4,5,14,2,NULL,'submitted',NOW()),
(118,11,1,4,5,15,NULL,1,'submitted',NOW()),
(119,11,1,4,5,16,3,NULL,'submitted',NOW()),
(120,11,1,4,5,17,4,NULL,'submitted',NOW());

INSERT INTO attachments (result_id, period_id, evaluatee_id, indicator_id, evidence_type_id, uploaded_by, file_name, mime_type, size_bytes, storage_path) VALUES
(101,1,3,4,4,3,'reflection_it01.pdf','application/pdf',1024,'seed/reflection_it01.pdf');
