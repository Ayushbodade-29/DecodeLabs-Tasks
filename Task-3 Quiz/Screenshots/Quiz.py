import random


def run_quiz():

    questions = [
        {
            "question": "What is the capital of France?",
            "options": ["Paris", "London", "Rome", "Berlin"],
            "answer": "Paris"
        },
        {
            "question": "Which planet is known as the Red Planet?",
            "options": ["Earth", "Jupiter", "Mars", "Venus"],
            "answer": "Mars"
        },
        {
            "question": "How many continents are there?",
            "options": ["5", "6", "7", "8"],
            "answer": "7"
        }
    ]

    score = 0

    print("\n==============================")
    print("    GENERAL KNOWLEDGE QUIZ")
    print("==============================")

    for question_number, q in enumerate(questions, start=1):

        # Make a copy of the options
        options = q["options"].copy()

        # Shuffle options every time
        random.shuffle(options)

        print(f"\nQuestion {question_number}: {q['question']}")

        # Display shuffled options
        for i, option in enumerate(options):
            print(f"{chr(65 + i)}. {option}")

        # Get user's answer
        while True:
            user_answer = input("\nEnter your answer (A/B/C/D): ").strip().upper()

            if user_answer in ["A", "B", "C", "D"]:
                break
            else:
                print("Invalid choice! Please enter A, B, C, or D.")

        # Convert A/B/C/D into option position
        selected_option = options[ord(user_answer) - 65]

        # Check answer
        if selected_option == q["answer"]:
            print("✓ Correct!")
            score += 1
        else:
            print("✗ Wrong!")
            print("Correct answer:", q["answer"])

    # Calculate result
    total_questions = len(questions)
    percentage = (score / total_questions) * 100

    print("\n==============================")
    print("          QUIZ RESULT")
    print("==============================")

    print("Correct Answers :", score)
    print("Total Questions :", total_questions)
    print(f"Percentage      : {percentage:.2f}%")

    if percentage == 100:
        print("Excellent! 🎉")
    elif percentage >= 60:
        print("Good job! 👍")
    else:
        print("Keep practicing! 📚")

    print("==============================")


# Main game loop
while True:

    run_quiz()

    # Ask whether the user wants to restart
    while True:
        again = input("\nDo you want to play again? (Y/N): ").strip().lower()

        if again in ["y", "yes"]:
            print("\n🔄 Restarting the quiz...\n")
            break

        elif again in ["n", "no"]:
            print("\nThanks for playing! 👋")
            exit()

        else:
            print("Invalid input! Please enter Y/Yes or N/No.")