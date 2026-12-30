import { usePageTitle } from "@/utils/usePageTitle";
import FeedbackForm from "@/components/Feedback/FeedbackForm";

const About = () => {
  usePageTitle("Sobre");

  return (
    <main className="page-enter mx-auto w-full max-w-[728px] flex-1 px-4 py-6 sm:px-6 md:py-10">
      <h1 className="page-title">Sobre</h1>

      <div className="mt-5 font-article text-lg leading-[1.75] text-prose">
        <p>
          Esse site consiste em um repositório de artigos que eu escreverei com o intuito de compartilhar meus aprendizados e experiências, sejam na área tech, nas finanças, livros que li, ou qualquer outro assunto que eu ache interessante. O objetivo é criar um espaço onde eu possa documentar meu conhecimento e, quem sabe, ajudar outras pessoas que estejam buscando informações sobre esses temas.
        </p>
      </div>

      <section className="mt-11 border-t border-line pt-8">
        <h2 className="text-2xl font-bold tracking-[-0.02em]">Tem algo a dizer?</h2>
        <p className="mt-2 mb-6 leading-relaxed text-muted">
          Envie um feedback sobre um artigo, sugira um tema, ou simplesmente mande uma mensagem. Ela chega direto para mim.
        </p>
        <FeedbackForm />
      </section>
    </main>
  );
};

export default About;
