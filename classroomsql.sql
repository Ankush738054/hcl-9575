-- CREATE DATABASE hcldb;
-- use hcldb;
-- create table trainers(
-- faculty_id int primary key,
-- faculty_name varchar(50),
-- designation varchar(20),
-- mobile_no int,
-- experience int,
-- salary int check(salary>0)
-- );
-- alter table trainers modify faculty_name varchar(50) not null;
-- alter table trainers add age int check(age>0);
-- create table department(
-- dept_id int primary key auto_increment,
-- dept_name varchar(30),
-- dept_loaction varchar(30),
-- category varchar(20)
-- );



create database school_db;
use school_db;
create table students(
student_id int auto_increment primary key,
name varchar(50) not null,
email varchar(100) unique,
age int check(age>5),
city varchar(20) default "Delhi",
admission_date date
);

INSERT INTO students (name, email, age, city, admission_date) VALUES
('Rahul Sharma',  'rahul.sharma@gmail.com',  21, 'Delhi',     '2024-07-01'),
('Priya Verma',   'priya.verma@gmail.com',   20, 'Ghaziabad', '2024-07-03'),
('Amit Singh',    'amit.singh@gmail.com',    22, 'Noida',     '2024-07-05'),
('Neha Gupta',    'neha.gupta@gmail.com',    19, 'Lucknow',   '2024-07-10'),
('Karan Mehta',   'karan.mehta@gmail.com',   23, 'Jaipur',    '2024-07-12'),
('Sneha Rao',     'sneha.rao@gmail.com',     21, 'Pune',      '2024-07-15'),
('Vikas Yadav',   'vikas.yadav@gmail.com',   24, 'Kanpur',    '2024-07-18'),
('Anjali Joshi',  'anjali.joshi@gmail.com',  20, DEFAULT,     '2024-07-20'),
('Rohit Kumar',   'rohit.kumar@gmail.com',   22, DEFAULT,     '2024-07-22'),
('Pooja Malhotra','pooja.malhotra@gmail.com',19, 'Chandigarh','2024-07-25');

select * from students;

create table marks(
mark_id int primary key,
student_id int,
subject varchar(30),
score int,
foreign key (student_id) references students(student_id)
);

alter table students add phone int;
alter table students modify phone varchar(15);
alter table students rename column city TO hometown;
create index idx_name on students(name);
CREATE TABLE students_backup LIKE students;
DROP TABLE students_backup;

INSERT INTO marks (mark_id, student_id, subject, score) VALUES
(1,  1,  'Maths', 85),
(2,  2,  'Java',  78),
(3,  3,  'SQL',   90),
(4,  4,  'Maths', 72),
(5,  5,  'Java',  66),
(6,  6,  'SQL',   88),
(7,  7,  'Maths', 59),
(8,  8,  'Java',  94),
(9,  9,  'SQL',   81),
(10, 10, 'Maths', 76);

SET SQL_SAFE_UPDATES = 0;
UPDATE marks SET score = score + 5 WHERE subject = 'Maths';
SET SQL_SAFE_UPDATES = 1;
SELECT * FROM marks WHERE subject = 'Maths';
UPDATE students
SET hometown = 'Noida'
WHERE student_id = 2;

SET SQL_SAFE_UPDATES = 0;
update students Set age = age + 1 where hometown = "Noida";
SET SQL_SAFE_UPDATES = 1;
